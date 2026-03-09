# Implementation Plan: Explain Why a Connection Is Valid (UC-39)

**Branch**: `039-explain-valid-connection` | **Date**: 2026-03-09 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/039-explain-valid-connection/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/039-explain-valid-connection/spec.md)
**Input**: Feature specification from `/specs/039-explain-valid-connection/spec.md`

## Summary

Implement server-authoritative accepted-connection explanations so validated teammate links present a human-readable explanation with shared team, season, and game type in the live turn result, preserve the same explanation for history review, expose additional supporting records to all active match participants when more than one valid record exists, and surface post-validation explanation failures with a transparency warning without changing the accepted outcome.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, authoritative match-state service, connection-validation/evidence service, match-history retrieval service, session/token validation utilities, real-time match transport, React gameplay explanation UI, Storybook-backed frontend component folders  
**Storage**: Session-domain runtime explanation display state and issue records; SQLite ownership unchanged for identity/profile/social/leaderboards; Neo4j ownership unchanged for NHL player graph and teammate-evidence data  
**Testing**: Automated integration tests per user story; contract tests for live explanation payloads, additional-supporting-record retrieval, and history explanation retrieval; resync/history consistency tests; post-validation explanation-failure tests; Storybook coverage for changed explanation-display components; latency verification for SC-006 and SC-007  
**Target Platform**: Web multiplayer application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: Accepted explanations appear within 1 second after acceptance finalization for at least 95% of accepted connections under normal operation; additional-supporting-record and history-explanation retrieval return within 1 second for at least 95% of requests under normal operation; history explanation remains identical to the live accepted explanation context  
**Constraints**: Validation and explanation selection remain server-authoritative; live accepted explanations and additional supporting records are visible to all active match participants; historical explanation review remains limited to authorized match participants and approved admin review paths; explanation content must include shared team, season, and game type when available; explanation-retrieval failures must not reverse acceptance or stall next-turn progression; frontend/backend remain in separate top-level folders with MVC separation preserved; frontend changes must stay in per-component folders with tests and Storybook files  
**Scale/Scope**: Active multiplayer accepted-connection feedback and history review for UC-39, covering primary explanation display, invalid-submission feedback separation, multiple-supporting-record review, and post-validation explanation-failure handling

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Turn state, timers, and move validation remain server-authoritative; accepted explanations and fallback warnings are synchronized deterministically across clients without altering the final ruling.
- [x] **Quality Gate**: Required automated tests are specified, including integration coverage per user story and contract tests for live and historical explanation interfaces.
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/UC-39.md`, `SCs/SC-39.md`, and acceptance tests in `ATs/AT-39.md`.
- [x] **Documentation Gate**: Applicable style-guide, documentation, and Storybook update obligations are captured through contract/model/quickstart artifacts and frontend component guidance.

## Project Structure

### Documentation (this feature)

```text
specs/039-explain-valid-connection/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── connection-explanation-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   ├── models/
│   ├── services/
│   ├── realtime/
│   └── validation/

frontend/
├── src/
│   ├── components/
│   │   └── gameplay/
│   │       └── ConnectionExplanation/
│   │           ├── ConnectionExplanation.tsx
│   │           ├── ConnectionExplanationHistory.tsx
│   │           ├── ConnectionExplanation.test.tsx
│   │           ├── ConnectionExplanationHistory.test.tsx
│   │           └── ConnectionExplanation.stories.tsx
│   ├── pages/
│   ├── services/
│   └── state/

tests/
├── contract/
└── integration/
```

**Structure Decision**: Use the constitution-required web split as the implementation target: backend API/controller concerns stay in `backend/src/api`, business rules in `backend/src/services` and `backend/src/validation`, and frontend explanation UI stays in a per-component folder with component code, tests, and Storybook. Shared contract and integration coverage is owned by top-level `tests/`. This workspace currently contains planning/spec artifacts only, but implementation must follow this structure.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- No unresolved `NEEDS CLARIFICATION` items remain.
- Research resolves explanation payload shape, shared-explanation content requirements, additional-record access scope, fallback behavior after accepted validation, incomplete-vs-unavailable warning semantics, history consistency policy, and performance measurement basis.

## Phase 1: Design and Contracts

- `data-model.md` defines the accepted explanation snapshot, supporting evidence records, supporting-record views, fallback warning records, live explanation result, and history explanation entry.
- `contracts/connection-explanation-api.md` defines live accepted-result payloads, additional-supporting-record retrieval, and history explanation retrieval behavior.
- `quickstart.md` provides scenario-driven verification for AT-39-01 through AT-39-04 plus clarification-derived explanation content and participant-visibility behavior.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts keep explanation generation, supporting-record selection, and history retrieval in backend-owned services while preserving existing SQLite/Neo4j ownership boundaries.
- [x] **Security Gate**: Session-scoped access is explicit; `registered_user` and `guest_user` may view live explanations only within matches they participate in, and `admin` remains limited to approved operational review paths.
- [x] **Real-Time Integrity Gate**: Contract and data model preserve one authoritative accepted outcome, deterministic explanation broadcast to active participants, and stable next-turn progression even when explanation details are partially unavailable.
- [x] **Quality Gate**: Design artifacts define integration and contract coverage for standard explanation display, invalid-submission feedback separation, multiple-supporting-record review, and explanation-retrieval failure handling.
- [x] **Traceability Gate**: Plan artifacts stay aligned with `UCs/UC-39.md`, `SCs/SC-39.md`, and `ATs/AT-39.md`.
- [x] **Documentation Gate**: Generated artifacts explicitly document accepted-explanation meaning, fallback transparency behavior, and Storybook obligations for the frontend explanation component.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
