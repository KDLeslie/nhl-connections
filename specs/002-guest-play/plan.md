# Implementation Plan: Guest Play Session

**Branch**: `002-guest-play` | **Date**: 2026-03-01 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/spec.md)
**Input**: Feature specification from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/spec.md`

## Summary

Update UC-02 to enforce quantified guest lifecycle rules and contract congruence, including explicit initial-start failure behavior after guest session creation with safe-retry-state semantics, one retry attempt within 3 minutes, cooldown trigger at 3 failures in 5 minutes, and 2-minute cooldown blocking.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, React UI layer, guest/session lifecycle services, token/session validation utilities  
**Storage**: Temporary session-domain guest lifecycle data; durable identity/profile ownership remains in account data store scope  
**Testing**: Integration tests for AT-02 flows + contract tests for guest interfaces + targeted lifecycle/throttle/retry policy tests  
**Target Platform**: Linux-hosted web game platform  
**Project Type**: Web application (frontend + backend split)  
**Performance Goals**: Meet SC-001 through SC-006 outcomes from spec, including retry-state transition timing requirement (NFR-001)  
**Constraints**: No inactivity timeout in active state; one retry within 3 minutes post-failure; cooldown threshold 3 failures/5 minutes with 2-minute block; no role escalation; no secret/plaintext credential logging  
**Scale/Scope**: UC-02 / SC-02 / AT-02 only, including initial-start-failure-safe-retry-state, creation-failure, retry, cooldown, exit-termination, and non-reuse paths

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Frontend/backend boundaries and temporary guest lifecycle ownership are preserved; durable account/profile ownership remains separate.
- [x] **Security Gate**: RBAC scope is explicit (`guest_user`), no guest-to-privileged role escalation, and secret-safe logging requirements are defined.
- [x] **Real-Time Integrity Gate**: Guest-entry multiplayer behavior remains server-authoritative for turn/timer/validation; failure and resync-safe behavior are defined by contract and lifecycle states.
- [x] **Quality Gate**: Integration coverage per user story and contract coverage for changed guest-session interfaces are specified.
- [x] **Traceability Gate**: Traceability mapping exists across FR/NFR to UC-02, SC-02, and AT-02.
- [x] **Documentation Gate**: Plan, research, data model, contract, quickstart, and agent-context update are included.

## Project Structure

### Documentation (this feature)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── guest-session-api.md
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

**Structure Decision**: Use web application split to isolate guest entry UI, backend session lifecycle, and contract/test boundaries.

## Phase 0: Research Plan

- Resolve quantified retry-window behavior and safe-retry-state semantics for initial-start failures.
- Resolve quantified cooldown policy and retry-after response requirements.
- Resolve non-sensitive observability event requirements.
- Resolve requirement-level dependency declarations and cross-artifact traceability.

## Phase 1: Design Plan

- Update `data-model.md` with quantified lifecycle states, retry counters/windows, cooldown policy state, and observability event entity.
- Update `contracts/guest-session-api.md` with explicit initial-start-failure response contract and safe-retry-state payload semantics.
- Update `quickstart.md` with implementation/test guidance aligned to FR-001..FR-014a and NFR-001..NFR-004.
- Run `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Updated design keeps guest state temporary and separated from durable account/profile domains.
- [x] **Security Gate**: Role boundaries and secret-safe observability requirements are explicit in spec/contract/data model.
- [x] **Real-Time Integrity Gate**: Initial-start failure and retry paths preserve server-authoritative gameplay entry semantics.
- [x] **Quality Gate**: Updated quickstart requires integration and contract coverage for all AT-02 paths and quantified policy conditions.
- [x] **Traceability Gate**: Spec traceability matrix and plan mappings cover UC-02/SC-02/AT-02 plus FR/NFR sets.
- [x] **Documentation Gate**: All required planning/design artifacts are updated for revised spec.

## Complexity Tracking

No constitutional violations requiring justification.
