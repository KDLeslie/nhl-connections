# Implementation Plan: Connect Two Random NHL Players in Single-Player Practice (UC-30)

**Branch**: `030-single-player-practice` | **Date**: 2026-03-03 | **Spec**: [/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/spec.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/spec.md)
**Input**: Feature specification from `/specs/030-single-player-practice/spec.md`

## Summary

Deliver single-player practice mode for connecting random NHL players through valid teammate chains with authoritative validation, explicit startup retry/timeout handling, session-scoped lifecycle, and complete FR congruence for structured rejection messaging (FR-008a), in-progress display fields (FR-018), and explicit FR-018..FR-020 contract traceability.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, React UI layer, gameplay validation service, session/token utilities, NHL graph path/teammate validation service  
**Storage**: Session-domain runtime data for active practice attempts/chains; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph + validation  
**Testing**: Automated integration tests per user story (UC-30/AT-30 coverage), contract tests for practice start/submit/exit/result interfaces, startup retry/timeout tests, structured rejection payload tests (FR-008a), and post-completion immutability tests  
**Target Platform**: Web application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: In a 30-day window with at least 500 starts, at least 99% of starts resolve to valid challenge or explicit retry state; in at least 100 timeout simulations (>15 seconds), 100% produce graceful timeout/retry without active-attempt creation; in at least 300 submissions, at least 95% show outcome feedback within 2 seconds  
**Constraints**: Guest-user accessible flow, no attempt persistence beyond session, no repeated player submissions in same chain, shortest-path length shown only after completion, max 3 automatic generation retries before manual retry state, rejection payload must always include reason category + corrective next step + unchanged-progress confirmation  
**Scale/Scope**: Single-player practice sessions for UC-30 covering startup, progression, invalid/repeated/dependency-unavailable rejections, completion, post-completion behavior, cancel/exit, and generation-failure recovery

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership boundaries (session runtime for practice attempts; SQLite identity/profile unchanged; Neo4j graph validation unchanged).
- [x] **Security Gate**: Guest-user scope is explicit; no privileged/admin-only gameplay path; RBAC roles (`admin`, `registered_user`, `guest_user`) remain identified and no secret-handling regression is introduced.
- [x] **Real-Time Integrity Gate**: Server-authoritative submission validation and deterministic attempt state transitions are explicit for accepted/rejected/completed/abandoned paths.
- [x] **Quality Gate**: Integration and contract test requirements are explicit, including startup timeout/retry, structured rejection payload fields, in-progress display completeness, and post-completion immutability.
- [x] **Traceability Gate**: Requirements traceability maps to `UCs/UC-30.md`, `SCs/SC-30.md`, and `ATs/AT-30.md`; contract traceability explicitly maps FR-018..FR-020.
- [x] **Documentation Gate**: Plan includes updates for research, data model, contracts, and quickstart with congruence fixes captured.

## Project Structure

### Documentation (this feature)

```text
specs/030-single-player-practice/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── single-player-practice-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   ├── services/
│   └── validation/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   ├── state/
│   └── services/
└── tests/

tests/
├── integration/
└── contract/
```

**Structure Decision**: Keep the project-standard web split and maintain spec/plan/data-model/contract congruence as the gating design artifact source for UC-30.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- No unresolved `NEEDS CLARIFICATION` items remain.
- Added explicit decisions for FR-008a structured rejection payload modeling, FR-018 startup/display congruence, and FR-018..FR-020 traceability completeness.

## Phase 1: Design and Contracts

- `data-model.md` explicitly models structured rejection-message components required by FR-008a.
- `contracts/single-player-practice-api.md` explicitly includes `currentPlayer` in startup success response and maps FR-018..FR-020 in traceability annotations.
- `quickstart.md` includes validation for FR-008a structured rejection fields, FR-018 in-progress field completeness at startup and current-state retrieval, and FR-019/FR-020 outcome behavior.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Session-scoped gameplay state remains separate from persistent identity/profile ownership.
- [x] **Security Gate**: Contracts preserve guest-access boundaries and do not expose privileged profile data.
- [x] **Real-Time Integrity Gate**: Deterministic and immutable state semantics are explicit across acceptance, rejection, completion, and dependency-unavailable outcomes.
- [x] **Quality Gate**: Design artifacts contain contract/integration validation hooks for FR-008a and FR-018..FR-020.
- [x] **Traceability Gate**: Contract traceability now explicitly maps FR-018, FR-019, and FR-020.
- [x] **Documentation Gate**: Updated artifacts reflect and close previously identified congruence gaps.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
