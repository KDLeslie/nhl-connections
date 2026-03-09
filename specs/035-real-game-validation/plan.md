# Implementation Plan: Validate Real NHL Connections (UC-35)

**Branch**: `035-real-game-validation` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/035-real-game-validation/spec.md)
**Input**: Feature specification from `/specs/035-real-game-validation/spec.md`

## Summary

Implement server-authoritative real-NHL-game teammate validation for active match submissions so accepted moves are backed by auditable NHL evidence, ambiguous player identities are resolved before final validation, and temporary validation-source outages fail closed without corrupting match progression.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, gameplay validation service, canonical player identity resolution service, match-state service, session/token validation utilities, real-time match transport, React gameplay submission/feedback UI layer  
**Storage**: Session-domain runtime validation outcomes and evidence references; SQLite ownership unchanged for identity/profile/social/leaderboards; Neo4j ownership unchanged for NHL player graph and teammate-validation evidence  
**Testing**: Automated integration tests per user story; contract tests for submission validation responses and real-time result events; ambiguity-resolution tests; outage/fail-closed behavior tests; evidence-reference auditability tests; latency verification for SC-006  
**Target Platform**: Web multiplayer application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: Accepted or rejected validation outcome returned within 2 seconds for at least 95% of attempts when evidence access is available; accepted submissions always include an auditable evidence reference  
**Constraints**: Validation is server-authoritative; qualifying overlap requires both players to appear in the same regular season or playoff NHL game for the same team; unresolved ambiguity must block acceptance; unavailable evidence access must fail closed; frontend/backend remain in separate top-level folders with MVC separation preserved  
**Scale/Scope**: Active multiplayer match submissions for UC-35 covering evidence-backed acceptance, unsupported-connection rejection, ambiguity resolution/blocking, and temporary validation-unavailable handling

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secret handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Turn state, timers, and move validation remain server-authoritative; validation-unavailable outcomes preserve stable state and do not advance play.
- [x] **Quality Gate**: Required automated tests are specified, including integration coverage per user story and contract tests for API and real-time validation result interfaces.
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/UC-35.md`, `SCs/SC-35.md`, and `ATs/AT-35.md`.
- [x] **Documentation Gate**: Applicable style-guide, documentation, and Storybook update obligations are captured through contract/model/quickstart artifacts and frontend component guidance.

## Project Structure

### Documentation (this feature)

```text
specs/035-real-game-validation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── real-game-validation-api.md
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
└── tests/

frontend/
├── src/
│   ├── components/
│   │   └── gameplay/
│   │       └── ValidationFeedback/
│   │           ├── ValidationFeedback.tsx
│   │           ├── ValidationFeedback.test.tsx
│   │           └── ValidationFeedback.stories.tsx
│   ├── pages/
│   ├── services/
│   └── state/
└── tests/

tests/
├── contract/
└── integration/
```

**Structure Decision**: Continue the project-standard web split, keep MVC separation explicit through backend `api`/`services`/`models` paths, and place any changed frontend gameplay UI in per-component subfolders that include component code, tests, and Storybook files.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- No unresolved `NEEDS CLARIFICATION` items remain.
- Research resolves the qualifying-overlap rule, evidence-source policy, ambiguity handling approach, fail-closed outage behavior, and auditability/performance expectations.

## Phase 1: Design and Contracts

- `data-model.md` defines authoritative validation entities for submissions, canonical identity resolution, evidence references, and temporary-unavailable outcomes.
- `contracts/real-game-validation-api.md` defines submission validation responses, real-time validation-result event semantics, and evidence review visibility rules.
- `quickstart.md` provides scenario-driven verification for AT-35-01 through AT-35-04 plus clarification-derived rule checks.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts keep validation and evidence lookup in backend-owned services and preserve existing SQLite/Neo4j ownership boundaries.
- [x] **Security Gate**: Session-scoped access is explicit; `registered_user` and `guest_user` may submit moves in active matches, and `admin` access is limited to operational review paths only.
- [x] **Real-Time Integrity Gate**: Contract and data model preserve authoritative validation ordering, non-mutating rejection/unavailable behavior, and stable match progression.
- [x] **Quality Gate**: Design artifacts define integration and contract coverage for success, rejection, ambiguity, and outage flows.
- [x] **Traceability Gate**: Plan artifacts stay aligned with `UCs/UC-35.md`, `SCs/SC-35.md`, and `ATs/AT-35.md`.
- [x] **Documentation Gate**: Generated artifacts explicitly document player-facing feedback semantics, evidence-backed acceptance rules, and audit references.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
