# Implementation Plan: Create Optional Player Account

**Branch**: `001-optional-player-account` | **Date**: 2026-03-01 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/spec.md)
**Input**: Feature specification from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/spec.md`

## Summary

Deliver optional player registration for guest users with explicit anti-abuse throttling (FR-011), deterministic idempotent retry semantics (FR-015), concurrent duplicate submission safety (FR-017), security-first precedence over speed metrics (FR-018), explicit retry eligibility timing in throttled responses (FR-021), and secure password hashing plus observability guarantees (FR-019, NFR-002, NFR-004).

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend framework, React UI, SQLite client for identity/profile data, existing Neo4j integration kept unchanged for gameplay graph  
**Storage**: SQLite for registration/account/profile writes; Neo4j unaffected by this feature scope  
**Testing**: Integration tests per user story + contract tests for registration interface + targeted unit tests for validation/throttling/idempotency/hashing logic + load test for 200 concurrent attempts  
**Target Platform**: Linux-hosted web platform  
**Project Type**: Web application (frontend + backend split)  
**Performance Goals**: 95% of valid non-throttled registrations complete in under 2 minutes (SC-001)  
**Constraints**: FR-011 threshold/window/cooldown, FR-015 identity+window idempotency matching, FR-017 concurrent at-most-once creation guarantee, FR-018 security controls override speed metric accounting, FR-019 Argon2id password hashing, FR-021 retry-after seconds required  
**Scale/Scope**: UC-01 / SC-01 / AT-01 scope only; NFR-004 requires support for at least 200 concurrent registration attempts, including duplicate-submit and retry scenarios

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Preserves frontend/backend boundaries with identity/profile data in SQLite and no Neo4j ownership change; frontend registration UI is implemented in per-component folders with code/tests/Storybook files.
- [x] **Security Gate**: Explicit guest-to-registered transition behavior, credential protection requirements, Argon2id hashing requirement, throttling policy, and no-plaintext-secrets requirement are defined.
- [x] **Real-Time Integrity Gate**: Registration path explicitly has no multiplayer turn/timer state mutation.
- [x] **Quality Gate**: Integration and contract testing requirements are specified for all success/failure/recovery paths, including explicit log-redaction, metric-accuracy, and password-policy coverage.
- [x] **Traceability Gate**: Plan is traceable to UC-01, SC-01, and AT-01 with FR references.
- [x] **Documentation Gate**: Plan includes updates to contracts, data model, quickstart, CI workflow guidance, and agent context.

## Project Structure

### Documentation (this feature)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── registration-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── tests/
└── backend/
    ├── src/
    │   ├── api/
    │   ├── services/
    │   └── models/
    └── tests/
        ├── integration/
        └── contract/
```

**Structure Decision**: Use web application split (`frontend/` + `backend/`) to satisfy constitutional full-stack boundary enforcement and isolate registration UI, validation logic, and persistence concerns. Registration UI components (including the register page component) live in per-component subfolders that co-locate component code, tests, and Storybook stories.

## Phase 0: Research Plan

- Confirm quantified anti-abuse policy representation in artifacts (FR-011).
- Confirm exact idempotency identity+time-window semantics and retry behavior (FR-015).
- Confirm concurrent duplicate submission at-most-once guarantee language (FR-017).
- Confirm precedence rule between security enforcement and speed metric accounting (FR-018).
- Confirm throttled response retry eligibility value requirements (FR-021).
- Confirm password hashing algorithm/parameter requirements and storage constraints (FR-019).
- Confirm observability interval and cooldown payload contract details (NFR-002, NFR-003).
- Confirm concurrency load acceptance target and verification approach (NFR-004).

## Phase 1: Design Plan

- Encode FR-011/FR-015/FR-017/FR-018/FR-019/FR-021 and NFR-002/NFR-003/NFR-004 in data model entities, state transitions, payload contracts, and constraints.
- Encode same semantics in registration interface contract with explicit trigger conditions and guarantees.
- Update quickstart with implementation/testing guidance tied to those FRs and NFRs, including load-test command path.
- Update Codex agent context for any new planning constraints.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Data ownership remains SQLite for identity/profile; graph store scope unchanged; frontend registration components follow per-component folder structure.
- [x] **Security Gate**: Throttle trigger, retry timing, idempotency matching semantics, Argon2id hashing, and secret-safe logging are explicit.
- [x] **Real-Time Integrity Gate**: Registration semantics remain isolated from turn/timer/move authority.
- [x] **Quality Gate**: Contract/integration/load coverage includes quantified throttling, idempotency window, concurrent duplicate conditions, hashing, and observability behavior.
- [x] **Traceability Gate**: FR-011, FR-015, FR-017, FR-018, FR-019, FR-021, and NFR-002/NFR-003/NFR-004 traced to design artifacts.
- [x] **Documentation Gate**: Updated plan/research/data model/contracts/quickstart/CI guidance/agent context completed.

## Complexity Tracking

No constitutional violations requiring justification.
