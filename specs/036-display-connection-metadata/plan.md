# Implementation Plan: Display Connection Metadata (UC-36)

**Branch**: `036-display-connection-metadata` | **Date**: 2026-03-09 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/036-display-connection-metadata/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/036-display-connection-metadata/spec.md)
**Input**: Feature specification from `/specs/036-display-connection-metadata/spec.md`

## Summary

Implement server-authoritative display of accepted-connection metadata so validated teammate links present team, season, and game type to all active match participants, persist one Accepted Connection Metadata Snapshot as the primary metadata snapshot for reconnect and history use, expose alternate valid contexts when available, and surface incomplete metadata honestly without fabricating values.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, authoritative match-state service, connection-validation/evidence service, match-history retrieval service, session/token validation utilities, real-time match transport, React gameplay metadata-display UI, Storybook-backed frontend component folders  
**Storage**: Session-domain runtime metadata display state and review flags; SQLite ownership unchanged for identity/profile/social/leaderboards; Neo4j ownership unchanged for NHL player graph and teammate-evidence metadata  
**Testing**: Automated integration tests per user story; contract tests for live metadata payloads and history metadata responses; resync/history consistency tests; incomplete-metadata transparency tests; Storybook coverage for changed metadata-display components; latency verification for SC-005  
**Target Platform**: Web multiplayer application (backend services + browser clients)  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: Primary metadata appears within 1 second after acceptance is finalized for at least 95% of accepted connections under normal operation; stored history metadata remains identical to the live accepted snapshot  
**Constraints**: Validation and metadata selection remain server-authoritative; live metadata is shown to all active match participants; stored history and alternate-context review are limited to authorized match participants and approved admin review paths; incomplete metadata must show a transparency notice that identifies missing required fields and never fabricated values; frontend/backend remain in separate top-level folders with MVC separation preserved; frontend changes must stay in per-component folders with tests and Storybook files  
**Scale/Scope**: Active multiplayer accepted-connection feedback and history review for UC-36, covering primary metadata display, alternate valid contexts, incomplete-metadata handling, and post-turn history consistency

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Turn state, timers, and move validation remain server-authoritative; accepted metadata and history snapshots are synchronized deterministically across clients and reconnect/resync flows.
- [x] **Quality Gate**: Required automated tests are specified, including integration coverage per user story and contract tests for live and historical metadata interfaces.
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/UC-36.md`, `SCs/SC-36.md`, and `ATs/AT-36.md`.
- [x] **Documentation Gate**: Applicable style-guide, documentation, and Storybook update obligations are captured through contract/model/quickstart artifacts and frontend component guidance.

## Project Structure

### Documentation (this feature)

```text
specs/036-display-connection-metadata/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── connection-metadata-api.md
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
│   │       └── ConnectionMetadata/
│   │           ├── ConnectionMetadata.tsx
│   │           ├── ConnectionMetadataHistory.tsx
│   │           ├── ConnectionMetadata.test.tsx
│   │           ├── ConnectionMetadataHistory.test.tsx
│   │           └── ConnectionMetadata.stories.tsx
│   ├── pages/
│   ├── services/
│   └── state/
└── tests/

tests/
├── contract/
└── integration/
```

**Structure Decision**: Continue the constitution-required web split, preserve MVC separation by keeping backend API/controller concerns in `api`, business rules in `services`/`validation`, and data shapes in `models`, and place any new or changed frontend metadata UI in a per-component folder that includes component code, tests, and Storybook stories.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- No unresolved `NEEDS CLARIFICATION` items remain.
- Research resolves interface shape, metadata snapshot policy, alternate-context presentation model, incomplete-metadata behavior, audience scope for live display, and performance measurement basis.

## Phase 1: Design and Contracts

- `data-model.md` defines the Accepted Connection Metadata Snapshot, alternate evidence contexts, review flags, live result payloads, and match-history entry relationships.
- `contracts/connection-metadata-api.md` defines live accepted-result payloads, additional-context retrieval, and history metadata retrieval behavior.
- `quickstart.md` provides scenario-driven verification for AT-36-01 through AT-36-04 plus clarification-derived live-visibility behavior.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts keep metadata selection, snapshot persistence, and history retrieval in backend-owned services while preserving existing SQLite/Neo4j ownership boundaries.
- [x] **Security Gate**: Session-scoped access is explicit; `registered_user` and `guest_user` may view metadata only within active matches they participate in, and `admin` remains limited to approved operational review paths.
- [x] **Real-Time Integrity Gate**: Contract and data model preserve one authoritative primary metadata context, deterministic broadcast to active participants, and consistent reconnect/history replay semantics.
- [x] **Quality Gate**: Design artifacts define integration and contract coverage for standard display, alternate contexts, incomplete metadata, and history consistency.
- [x] **Traceability Gate**: Plan artifacts stay aligned with `UCs/UC-36.md`, `SCs/SC-36.md`, and `ATs/AT-36.md`.
- [x] **Documentation Gate**: Generated artifacts explicitly document player-facing metadata meaning, fallback transparency behavior, and Storybook obligations for the frontend display component.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
