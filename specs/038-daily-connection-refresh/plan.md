# Implementation Plan: Refresh NHL Connection Data Daily (UC-38)

**Branch**: `038-daily-connection-refresh` | **Date**: 2026-03-09 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/038-daily-connection-refresh/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/038-daily-connection-refresh/spec.md)
**Input**: Feature specification from `/specs/038-daily-connection-refresh/spec.md`

## Summary

Implement backend-only daily NHL relationship-data refresh planning so a scheduled job fetches all eligible source changes available at refresh start, validates and normalizes them, applies updates to the authoritative relationship dataset, blocks invalid or partial publication, preserves the last known good dataset during failures, and keeps active matches pinned to one consistent validation dataset version during refresh overlap.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, scheduled refresh job orchestration, NHL source ingestion client, normalization and validation services, Neo4j graph-update layer, validation-version routing service, operational alerting/logging hooks, session/token validation utilities for approved admin controls  
**Storage**: Neo4j-owned NHL relationship dataset and version metadata for gameplay validation; session-domain refresh-run and overlap-tracking state; SQLite ownership unchanged for identity/social/leaderboards  
**Testing**: Automated integration tests per user story; contract tests for refresh status/control and dataset-version inspection interfaces if they change; overlap-consistency tests; failure-retry and publication-guardrail tests; CI runs `npm test && npm run lint`  
**Target Platform**: Web application backend services supporting browser-based gameplay clients  
**Project Type**: Web application (React frontend + Node.js backend)  
**Performance Goals**: At least 95% of successful daily refresh runs publish a validated dataset within 30 minutes of scheduled refresh start; active validation datasets remain within 24 hours of the last successful published refresh under normal operation; overlap handling produces 0 mixed-version validation outcomes within a single active match  
**Constraints**: React frontend and Node.js backend remain separate top-level areas; MVC separation must be preserved; SQLite ownership remains unchanged; Neo4j remains the owner of NHL relationship validation data; daily refresh scope is limited to NHL relationship data and must not modify account/profile/match-rule data; the refresh includes all source changes available up to the exact refresh start time; no-change refresh runs remain successful without creating a replacement dataset version; secrets for source credentials, graph access, session validation, and alerting must be loaded from `.env` or a managed secret store and never committed  
**Scale/Scope**: UC-38 backend refresh scope only, covering scheduled triggering, source fetch, normalization, relationship-data application, quality-gated publication, failed-run fallback, overlap-safe dataset versioning, and operator visibility into active dataset state

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves React frontend + Node.js backend boundaries and data ownership (SQLite for identity/social/leaderboards, Neo4j for player-graph gameplay validation).
- [x] **Security Gate**: AuthN/AuthZ impacts are defined, RBAC roles (`admin`, `registered_user`, `guest_user`) are identified, and secrets handling via `.env` or secret store is documented.
- [x] **Real-Time Integrity Gate**: Match validation remains server-authoritative because dataset-version routing is controlled by backend refresh and validation services; active-match overlap behavior is explicitly defined.
- [x] **Quality Gate**: Required automated tests are specified, including integration coverage per user story and contract tests for refresh-control or dataset-version interfaces when they change.
- [x] **Traceability Gate**: Requirements traceability is mapped across user stories, `UCs/UC-38.md`, `SCs/SC-38.md`, and `ATs/AT-38.md`.
- [x] **Documentation Gate**: Applicable style-guide, file/function documentation, and backend-only Storybook impact guidance are captured through generated design artifacts and implementation notes.

## Project Structure

### Documentation (this feature)

```text
specs/038-daily-connection-refresh/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── daily-connection-refresh-api.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   ├── models/
│   ├── services/
│   ├── jobs/
│   ├── graph/
│   └── validation/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── state/

tests/
├── contract/
└── integration/
```

**Structure Decision**: Continue the constitution-required web split. Keep refresh scheduling, source retrieval, validation, dataset publication, overlap-safe version routing, and operator-facing status access in backend `api`/`services`/`jobs`/`graph`/`validation` paths, preserve MVC separation, keep shared integration and contract coverage in the top-level `tests/` directory, and keep any future frontend changes in per-component folders that include component code, tests, and Storybook files. No frontend implementation changes are required for this backend-only feature unless later work introduces explicit operator UI surfaces.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- No unresolved `NEEDS CLARIFICATION` items remain.
- Research resolves refresh triggering ownership, no-change publication handling, last-known-good fallback policy, overlap-safe dataset-version routing, operator visibility expectations, and testing strategy for the daily refresh lifecycle.

## Phase 1: Design and Contracts

- `data-model.md` defines daily refresh runs, candidate and published dataset versions, active match validation bindings, refresh failure alerts, and their lifecycle rules.
- `contracts/daily-connection-refresh-api.md` defines approved refresh trigger, refresh status inspection, active dataset inspection, and validation-safe dataset selection behavior for the daily refresh feature surface.
- `quickstart.md` provides scenario-driven verification for AT-38-01 through AT-38-04 plus clarification-derived checks for same-day cutoff, no-change runs, and maximum staleness.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.
- Traceability remains explicit: `FR-001` through `FR-007` map to successful scheduled refresh and publication artifacts, `FR-008` through `FR-011` map to failure and fallback artifacts, and `FR-012` through `FR-016a` map to overlap handling, active-version visibility, and operational freshness expectations.

## Post-Design Constitution Re-check

- [x] **Architecture Gate**: Design artifacts keep refresh orchestration, relationship-data updates, dataset publication, and overlap routing in backend-owned services and preserve existing SQLite/Neo4j ownership boundaries.
- [x] **Security Gate**: Approved `admin` and backend-service-only refresh controls are explicit; `registered_user` and `guest_user` remain outside privileged refresh operations.
- [x] **Real-Time Integrity Gate**: Contracts and data model preserve deterministic multiplayer validation by pinning active matches to one dataset version and preventing partial or failed refresh candidates from becoming authoritative.
- [x] **Quality Gate**: Design artifacts define integration and contract coverage for successful refresh, source-fetch failure, integrity-check blocking, no-change runs, and overlap-safe dataset routing.
- [x] **Traceability Gate**: Plan artifacts stay aligned with `UCs/UC-38.md`, `SCs/SC-38.md`, and `ATs/AT-38.md`.
- [x] **Documentation Gate**: Generated artifacts document refresh semantics, fallback behavior, and backend-only operational impact without introducing unnecessary frontend Storybook work.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Implementation Status

- Implemented on 2026-03-15 in `backend/src/api/admin/datasetRefresh/`, `backend/src/jobs/datasetRefresh/`, `backend/src/services/datasetRefresh/`, and `backend/src/validation/datasetVersion/`.
- Automated coverage now includes UC-38 unit, contract, integration, and AT-38 acceptance tests under `backend/tests/`.
- Verification evidence is recorded in `validations/checklists.md`, `validations/plans.md`, and `validations/specifications.md`.

## Complexity Tracking

No constitutional violations requiring justification.
