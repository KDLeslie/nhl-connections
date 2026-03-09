# Implementation Plan: Store Player Relationships as a Graph (UC-37)

**Branch**: `037-player-relationship-graph` | **Date**: 2026-03-09 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/037-player-relationship-graph/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/037-player-relationship-graph/spec.md)
**Input**: Feature specification from `/specs/037-player-relationship-graph/spec.md`

## Summary

Implement backend-only ingestion and graph-update planning for NHL teammate relationships so normalized source data creates or updates canonical player nodes, persists teammate edges with evidence metadata, removes stale active relationships when source truth changes, degrades safely under partial-write or indexing-lag conditions, and keeps validation queries bound to the last fully query-ready graph state.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, ingestion orchestration service, canonical player identity resolution service, Neo4j graph-access layer, validation query service, operational alerting/logging hooks, session/token validation utilities for approved admin controls  
**Storage**: Neo4j-owned NHL player graph data for canonical player nodes and teammate relationships; session-domain ingestion/recovery/indexing runtime state; SQLite ownership unchanged for identity/social/leaderboards  
**Testing**: Automated integration tests per user story; contract tests for ingestion/recovery/status interfaces and validation-query contract changes; graph-update reconciliation tests; indexing-lag degradation tests; stale-relationship removal tests; CI runs `npm test && npm run lint`  
**Target Platform**: Web application backend services supporting browser-based gameplay clients  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: At least 95% of successful relationship updates become query-ready within 5 minutes of ingestion start; at least 95% of validation queries against newly query-ready relationship data complete within 1 second under normal operation; degraded indexing incidents return to normal query-ready operation within 10 minutes after backlog clearance  
**Constraints**: React frontend and Node.js backend remain separate top-level areas; MVC separation must be preserved; SQLite ownership remains unchanged; Neo4j remains the source of NHL graph data; valid teammate relationships are limited to regular season or playoff same-game overlap for the same team; latest canonical source data is authoritative for active query use while removed relationships remain audit-visible; indexing lag must force validation to rely on the last fully query-ready graph state; graph write and recovery controls are limited to approved backend and `admin` workflows; secrets for graph credentials, session validation, and operational alerts must be loaded from `.env` or a managed secret store and never committed  
**Scale/Scope**: UC-37 backend ingestion and graph-maintenance scope only, covering canonical player-node updates, teammate-edge updates, stale active-relationship removal, conflicted-record isolation, failed-write recovery, indexing-lag degradation, and validation-query readiness

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secret handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Move validation remains server-authoritative because validation queries use only the last fully query-ready graph state during degraded indexing conditions; no client-side graph decisions are introduced.
- [x] **Quality Gate**: Required automated tests are specified, including integration coverage per user story and contract tests for ingestion/recovery/query interfaces when they change.
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/UC-37.md`, `SCs/SC-37.md`, and `ATs/AT-37.md`.
- [x] **Documentation Gate**: Applicable style-guide, file/function documentation, and backend-only Storybook impact guidance are captured through generated design artifacts and implementation notes.

## Project Structure

### Documentation (this feature)

```text
specs/037-player-relationship-graph/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── player-relationship-graph-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   ├── models/
│   ├── services/
│   ├── graph/
│   ├── validation/
│   └── jobs/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── state/
└── tests/

tests/
├── contract/
└── integration/
```

**Structure Decision**: Continue the constitution-required web split. Keep ingestion controls, graph persistence, recovery behavior, and validation-query access in backend `api`/`services`/`graph`/`jobs` paths, preserve MVC separation, and make no frontend implementation changes for this backend-only feature unless later work introduces explicit admin UI surfaces.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- No unresolved `NEEDS CLARIFICATION` items remain.
- Research resolves the valid teammate-evidence rule, latest-source reconciliation policy, indexing-lag validation policy, conflicted-record isolation behavior, failed-record diagnostics, backend interface scope, and the distinction between active validation data and audit-visible inactive records.

## Phase 1: Design and Contracts

- `data-model.md` defines canonical player records, teammate relationship records, relationship update batches, failed relationship records, indexing lag incidents, and their lifecycle rules.
- `contracts/player-relationship-graph-api.md` defines ingestion batch submission, recovery retry, batch status inspection, and validation-query behavior for the graph-maintenance feature surface.
- `quickstart.md` provides scenario-driven verification for AT-37-01 through AT-37-04 plus clarification-derived reconciliation and degradation checks.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.
- Traceability remains explicit: `FR-001` through `FR-005` map to ingestion and query-readiness artifacts, `FR-006` through `FR-008` map to identity and reconciliation artifacts, `FR-009` through `FR-011a` map to recovery artifacts, and `FR-012` through `FR-015a` map to degraded-mode validation behavior.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts keep graph writes, reconciliation, recovery, and query-readiness concerns in backend-owned services and preserve existing SQLite/Neo4j ownership boundaries.
- [x] **Security Gate**: Approved `admin` and backend-service-only ingestion or recovery paths are explicit; `registered_user` and `guest_user` remain outside privileged graph-maintenance operations.
- [x] **Real-Time Integrity Gate**: Contracts and data model preserve deterministic validation behavior by preventing partially indexed or stale relationship data from becoming authoritative for gameplay queries.
- [x] **Quality Gate**: Design artifacts define integration and contract coverage for successful ingestion, identity conflict handling, failed-write recovery, stale-relationship removal, and indexing-lag degradation.
- [x] **Traceability Gate**: Plan artifacts stay aligned with `UCs/UC-37.md`, `SCs/SC-37.md`, and `ATs/AT-37.md`.
- [x] **Documentation Gate**: Generated artifacts document backend ingestion semantics, operator-facing recovery expectations, traceability references, and backend-only impact without introducing unnecessary frontend Storybook work.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Complexity Tracking

No constitutional violations requiring justification.
