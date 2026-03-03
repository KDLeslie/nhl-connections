# Implementation Plan: Secure Player Login

**Branch**: `003-secure-login` | **Date**: 2026-03-01 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/spec.md)
**Input**: Feature specification from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/spec.md`

## Summary

Refine UC-03 planning/design artifacts to ensure contract and data-model congruence with clarified functional requirements, including remember-me lifecycle constraints (FR-003b/FR-003c), MFA retry and challenge-limit behavior (FR-012b/FR-012c), concurrent-session guidance payload requirements (FR-015a), profile-retry/completeness gating (FR-016a/FR-017a), and explicit `registered_user` route authorization boundaries (FR-019).

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, React UI layer, authentication service, session/token management utilities, profile retrieval service  
**Storage**: SQLite for identity/profile/account data; Neo4j ownership unchanged for gameplay graph validation  
**Testing**: `npm test` for automated suites + contract tests for login/session API behavior + lint via `npm run lint`  
**Target Platform**: Linux-hosted web game platform  
**Project Type**: Web application (frontend + backend split)  
**Performance Goals**: 100% pass of AT-03 acceptance flows and SC-001..SC-009 outcomes  
**Constraints**: 15-minute lockout after 10 failed attempts; one-time-code MFA only; max 5 failed MFA code submissions per challenge before challenge invalidation; concurrent login replaces prior session with deterministic guidance payload fields; no inactivity timeout; remember-me token lifetime capped at 30 days with rotation on automatic sign-in and immediate invalidation on logout/revocation/credential reset; full-profile-availability gate requires required identity + progress + ELO; no secret/plaintext credential logging; protected gameplay routes require successful auth and `registered_user` role; gameplay-route access for expired/revoked/superseded sessions must be denied by server-authoritative validation
**Scale/Scope**: UC-03 / SC-03 / AT-03 only; includes success and failure login branches, lockout and recovery, MFA retry behavior while challenge is valid, profile-retrieval retry behavior after restoration, and explicit profile completeness boundary

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves frontend/backend boundaries and keeps SQLite/Neo4j ownership boundaries explicit.
- [x] **Security Gate**: AuthN/AuthZ and role boundaries are explicit (`registered_user` only after successful auth), with secret-safe handling/logging requirements.
- [x] **Real-Time Integrity Gate**: Session replacement/revocation remains server-authoritative for authenticated gameplay access.
- [x] **Quality Gate**: Integration and contract-test expectations are specified for all AT-03 branches and clarified FR semantics.
- [x] **Traceability Gate**: FR updates remain mapped to UC-03, SC-03, and AT-03 in spec and design artifacts.
- [x] **Documentation Gate**: Plan, research, data model, contracts, quickstart, and agent-context update are included.

## Project Structure

### Documentation (this feature)

```text
/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── auth-login-api.md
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

**Structure Decision**: Keep web-app split: login UX and messages in frontend, policy and decision authority in backend services/contracts.

## Phase 0: Research Plan

- Confirm explicit contract semantics for FR-012b MFA retry behavior with challenge-validity boundary.
- Confirm explicit contract semantics for FR-016a retry eligibility after profile data restoration.
- Confirm explicit data-model + contract semantics for FR-017a full-profile-availability criteria.
- Confirm observability/security logging semantics remain constitution-aligned for refined failure/retry flows.

## Phase 1: Design Plan

- Update `data-model.md` to encode required profile completeness fields as normative validation criteria.
- Update `contracts/auth-login-api.md` to encode:
  - explicit MFA retry guarantee while challenge remains valid,
  - explicit MFA failed-attempt challenge limit behavior and login-restart semantics,
  - explicit retryable login behavior after profile retrieval failure when data is restored,
  - explicit machine-readable profile completeness boundary fields in profile-unavailable responses,
  - explicit concurrent-session guidance payload fields (`reasonCode`, `displacedSessionAt`, `recommendedNextAction`, `supportReference`).
- Update frontend auth UI design to use per-component folders with colocated tests and Storybook stories for login and MFA guidance components.
- Update backend authorization design to enforce `registered_user` role gating for protected account gameplay routes and contract-test that behavior.
- Update backend session-validity guard design to enforce server-authoritative denial of expired, revoked, and superseded sessions on protected gameplay routes.
- Update `quickstart.md` test guidance for FR-012b/FR-016a/FR-017a congruence checks.
- Run `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design updates are interface/data-model refinements only; boundaries are preserved.
- [x] **Security Gate**: MFA retry and profile retry semantics remain secure and explicit without secret leakage.
- [x] **Real-Time Integrity Gate**: Session replacement/revocation behavior remains server-authoritative.
- [x] **Quality Gate**: Contract-level semantics now explicitly cover previously implied FR branches.
- [x] **Traceability Gate**: FR-012b/FR-016a/FR-017a now map directly to updated data-model and contract sections.
- [x] **Documentation Gate**: Updated planning, research, data model, contracts, quickstart, and validation entry are present.

## Complexity Tracking

No constitutional violations requiring justification.
