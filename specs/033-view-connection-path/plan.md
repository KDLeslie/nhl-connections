# Implementation Plan: View Full Connection Path (UC-33)

**Branch**: `033-view-connection-path` | **Date**: 2026-03-04 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/spec.md)
**Input**: Feature specification from `/specs/033-view-connection-path/spec.md`

## Summary

Implement post-completion full-path review so solo players can view the authoritative ordered NHL connection path for any owned completed attempt, with explicit step-order readability semantics (including preserved full-sequence visibility), deterministic unavailable/cancel handling, and measurable display-time behavior aligned to UC-33/SC-33/AT-33.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, completed-attempt retrieval service, session/token validation middleware, NHL graph path retrieval service, React result/path-view UI  
**Storage**: Session-domain runtime/result-view request and feedback state; SQLite identity/profile ownership unchanged; Neo4j gameplay graph/path ownership unchanged  
**Testing**: Contract tests for full-path retrieval/cancel/unavailable/eligibility semantics; integration tests for valid display, strict order + full-sequence visibility, repeated-view consistency, temporary-unavailable recoverability semantics, owner-only access controls (including non-owner denial), and edge-case behavior (two-step path, completion-finalizing race, rapid repeated requests); scenario-metric validation for SC-001 through SC-007 including SC-006 usability evidence capture  
**Target Platform**: Web application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: At least 95% of valid full-path requests display within 1 second in normal operation (SC-007), where normal operation means owner-authorized requests for existing completed attempts under baseline test load with no simulated outages/fault injection/network impairment  
**Constraints**: Full path must include start/end players, explicit step-order indicators, preserved full-sequence visibility, read-only state behavior, distinct temporary-unavailable handling only for recoverable interruptions on otherwise eligible attempts, and cancel before/during display without state mutation  
**Scale/Scope**: Solo challenge post-completion review only; includes owned-attempt retrieval, path rendering semantics, unavailable/error handling, repeated-view consistency, and cancel flow

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and existing data ownership split (SQLite identity/profile, Neo4j NHL graph/path data).
- [x] **Security Gate**: AuthN/AuthZ impacts are explicit via session validation + owner-only access checks; RBAC roles (`guest_user`, `registered_user`, `admin`) are identified; no new secret handling beyond existing `.env`/secret-store policy.
- [x] **Real-Time Integrity Gate**: Feature remains read-only against authoritative completed-attempt/path state; cancel and unavailable flows are deterministic and non-mutating.
- [x] **Quality Gate**: Required contract + integration tests and measurable scenario outcomes are specified for all user stories and success criteria.
- [x] **Traceability Gate**: Requirement mapping remains explicit across `UCs/UC-33.md`, `SCs/SC-33.md`, and `ATs/AT-33.md`.
- [x] **Documentation Gate**: Plan includes player-facing guidance updates and frontend component documentation/testing/story updates for changed path-view UI.

## Project Structure

### Documentation (this feature)

```text
specs/033-view-connection-path/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── full-connection-path-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   ├── middleware/
│   ├── models/
│   └── services/
└── tests/
    ├── contract/
    └── integration/

frontend/
├── src/
│   ├── components/
│   │   └── results/
│   │       ├── FullConnectionPathView/
│   │       │   ├── FullConnectionPathView.tsx
│   │       │   ├── FullConnectionPathView.test.tsx
│   │       │   └── FullConnectionPathView.stories.tsx
│   │       ├── FullConnectionPathUnavailableState/
│   │       │   ├── FullConnectionPathUnavailableState.tsx
│   │       │   ├── FullConnectionPathUnavailableState.test.tsx
│   │       │   └── FullConnectionPathUnavailableState.stories.tsx
│   │       └── CompletedAttemptSummary/
│   │           ├── CompletedAttemptSummary.tsx
│   │           ├── CompletedAttemptSummary.test.tsx
│   │           └── CompletedAttemptSummary.stories.tsx
│   └── services/
```

**Structure Decision**: Use the repository-standard web split (`backend/`, `frontend/`) with results UI implemented as per-component subfolders containing component code, colocated tests, and Storybook stories, plus backend API/service layers for retrieval, authorization, temporary-unavailable classification, and close/cancel behavior.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All clarification-derived behavior decisions are resolved, including explicit FR-005b readability semantics and FR-014a recoverable temporary-failure eligibility semantics.
- No `NEEDS CLARIFICATION` items remain.

## Phase 1: Design and Contracts

- `data-model.md` defines completed-attempt/path/view entities, explicit full-sequence-visibility policy state, temporary-failure recoverability + eligibility constraints, and non-mutating cancel lifecycle.
- `contracts/full-connection-path-api.md` defines full-path retrieval and close interfaces with explicit full-sequence-visibility guarantees and temporary-unavailable eligibility/recoverability guarantees.
- `quickstart.md` defines verification flows and scenario-metric checks for SC-001 through SC-007, including new checks for FR-005b and FR-014a semantics.
- Agent context refreshed using `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts preserve backend/frontend boundaries and SQLite/Neo4j ownership split.
- [x] **Security Gate**: Owner-scoped access controls and RBAC role expectations remain explicit in contracts.
- [x] **Real-Time Integrity Gate**: Read-only authoritative-result semantics with deterministic cancel/unavailable behavior are explicit and testable.
- [x] **Quality Gate**: Contract/integration coverage and measurable success metrics are captured in quickstart + spec alignment.
- [x] **Traceability Gate**: Story/requirement coverage is mapped to UC/SC/AT artifacts.
- [x] **Documentation Gate**: Planned updates include player-facing wording and component-level docs/tests/story coverage.

## Phase 2: Planning Readiness

- Planning prerequisites are complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
