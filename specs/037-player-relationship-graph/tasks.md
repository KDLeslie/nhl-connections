# Tasks: Store Player Relationships as a Graph (UC-37)

**Input**: Design documents from `/specs/037-player-relationship-graph/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included because the feature defines backend interfaces in `contracts/player-relationship-graph-api.md`.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Every task includes an exact file path

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `tests/`
- UC-37 is backend-only; no frontend implementation tasks are required for this feature

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the backend module and test scaffolding required by the plan

- [ ] T001 Create graph-maintenance source folders and entry files in `backend/src/api/admin/`, `backend/src/api/internal/`, `backend/src/config/`, `backend/src/graph/`, `backend/src/jobs/`, `backend/src/models/`, `backend/src/services/`, and `backend/src/validation/`
- [ ] T002 Create contract and integration test scaffolding in `tests/contract/player-relationship-graph/` and `tests/integration/player-relationship-graph/`
- [ ] T003 [P] Create graph-maintenance environment placeholders in `backend/.env.example` and `backend/src/config/graph-maintenance-config.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core graph-maintenance primitives that MUST exist before any user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Implement shared batch-status and read-mode enums in `backend/src/models/relationship-update-batch.js`
- [ ] T005 [P] Implement normalized ingestion and failed-record models in `backend/src/models/normalized-player-record.js`, `backend/src/models/normalized-relationship-evidence-record.js`, and `backend/src/models/failed-relationship-record.js`
- [ ] T006 [P] Implement canonical player, teammate relationship, and indexing-lag models in `backend/src/models/canonical-player-record.js`, `backend/src/models/teammate-relationship-record.js`, and `backend/src/models/indexing-lag-incident.js`
- [ ] T007 Implement Neo4j graph repository primitives for node upsert, relationship upsert, relationship deactivation, and query-ready reads in `backend/src/graph/player-relationship-repository.js`
- [ ] T008 [P] Implement graph-maintenance observability and alert helper in `backend/src/services/graph-maintenance-observability-service.js`
- [ ] T009 [P] Wire RBAC-protected admin and internal route shells in `backend/src/api/admin/graph-ingestion-routes.js` and `backend/src/api/internal/validation-relationship-routes.js`
- [ ] T010 Implement shared request validation for batch submission, retry, and validation query inputs in `backend/src/services/graph-maintenance-request-validator.js`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Publish Query-Ready Relationship Data (Priority: P1) 🎯 MVP

**Goal**: Ingest normalized NHL relationship data into canonical player nodes and teammate edges, index it, and make it queryable for validation

**Independent Test**: Submit a valid relationship update batch, wait for indexing, and verify that player nodes, teammate relationships, and validation-safe query responses are available for the ingested player pair

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T011 [P] [US1] Add contract test for batch submission and validation-safe relationship query in `tests/contract/player-relationship-graph/ingestion-and-query.contract.test.js`
- [ ] T012 [P] [US1] Add integration test for the ingest-index-query happy path in `tests/integration/player-relationship-graph/us1-query-ready-ingestion.test.js`

### Implementation for User Story 1

- [ ] T013 [US1] Implement graph ingestion orchestration for successful batch processing in `backend/src/services/graph-ingestion-service.js`
- [ ] T014 [US1] Implement player-node and teammate-edge upsert logic in `backend/src/graph/player-relationship-repository.js`
- [ ] T015 [US1] Implement admin batch submission handling in `backend/src/api/admin/graph-ingestion-routes.js`
- [ ] T016 [US1] Implement validation-safe relationship querying in `backend/src/validation/player-relationship-query-service.js` and `backend/src/api/internal/validation-relationship-routes.js`
- [ ] T017 [US1] Add query-ready completion timing and successful-batch status transitions in `backend/src/services/graph-ingestion-service.js`

**Checkpoint**: User Story 1 should now ingest valid data and serve authoritative graph queries independently

---

## Phase 4: User Story 2 - Prevent Identity Conflicts from Polluting the Graph (Priority: P2)

**Goal**: Resolve or isolate duplicate/conflicting player identities before affected writes become active while allowing unaffected records to continue

**Independent Test**: Submit a batch containing conflicting player identities and verify that conflicted records are isolated, unaffected records continue processing, and no unresolved duplicate identities become active in the graph

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T018 [P] [US2] Add contract test for conflicted-record isolation and batch-status reporting in `tests/contract/player-relationship-graph/identity-conflict.contract.test.js`
- [ ] T019 [P] [US2] Add integration test for duplicate/conflicting identity isolation in `tests/integration/player-relationship-graph/us2-identity-conflict.test.js`

### Implementation for User Story 2

- [ ] T020 [US2] Implement canonical identity resolution and conflicted-record isolation in `backend/src/services/canonical-player-identity-resolution-service.js`
- [ ] T021 [US2] Integrate conflict isolation and unaffected-record continuation into `backend/src/services/graph-ingestion-service.js`
- [ ] T022 [US2] Update batch status payloads for conflict outcomes in `backend/src/models/relationship-update-batch.js` and `backend/src/api/admin/graph-ingestion-routes.js`
- [ ] T023 [US2] Implement stale active-relationship reconciliation rules in `backend/src/graph/player-relationship-repository.js`

**Checkpoint**: User Story 2 should now protect graph integrity from identity conflicts without blocking unrelated records

---

## Phase 5: User Story 3 - Recover Safely from Partial Write or Indexing Problems (Priority: P3)

**Goal**: Preserve successful writes, retry failed records, degrade safely during indexing lag, and keep validation tied to the last fully query-ready graph state

**Independent Test**: Force partial relationship-write failures and indexing lag, then verify recovery retry behavior, manual-intervention visibility, lag alerts, and last-query-ready-state validation responses

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T024 [P] [US3] Add contract test for retry-failures and degraded-indexing status interfaces in `tests/contract/player-relationship-graph/recovery-and-lag.contract.test.js`
- [ ] T025 [P] [US3] Add integration test for partial-write recovery and lag read-mode behavior in `tests/integration/player-relationship-graph/us3-recovery-and-lag.test.js`

### Implementation for User Story 3

- [ ] T026 [US3] Implement failed-write capture and retry workflow in `backend/src/jobs/relationship-recovery-job.js` and `backend/src/services/graph-recovery-service.js`
- [ ] T027 [US3] Implement indexing-lag monitoring and last-query-ready-state enforcement in `backend/src/jobs/graph-index-monitor-job.js` and `backend/src/validation/player-relationship-query-service.js`
- [ ] T028 [US3] Update admin batch status and retry handlers with lag/read-mode/manual-intervention fields in `backend/src/api/admin/graph-ingestion-routes.js`
- [ ] T029 [US3] Extend observability for failure counts, lag incidents, and manual-intervention visibility in `backend/src/services/graph-maintenance-observability-service.js`

**Checkpoint**: User Story 3 should now handle partial failures and degraded indexing without breaking authoritative validation behavior

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation and cross-story readiness tasks

- [ ] T030 [P] Update backend purpose comments and function-level documentation in `backend/src/services/graph-ingestion-service.js`, `backend/src/services/graph-recovery-service.js`, and `backend/src/validation/player-relationship-query-service.js`
- [ ] T031 Update backend graph-maintenance operations guidance in `backend/docs/graph-maintenance-operations.md` and run the UC-37 quickstart scenarios in `specs/037-player-relationship-graph/quickstart.md`
- [ ] T032 Run the full UC-37 contract and integration test suites in `tests/contract/player-relationship-graph/` and `tests/integration/player-relationship-graph/`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T033 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion
- **User Story 2 (Phase 4)**: Depends on Foundational completion and reuses the ingestion path established in User Story 1
- **User Story 3 (Phase 5)**: Depends on Foundational completion and reuses the ingestion/query path established in User Story 1
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Starts after Foundational - MVP and base ingestion/query capability
- **User Story 2 (P2)**: Starts after User Story 1 establishes batch ingestion; independently verifiable after the shared ingestion path exists, as conflict-isolation behavior
- **User Story 3 (P3)**: Starts after User Story 1 establishes batch ingestion/query flow; independently verifiable after the shared ingestion/query path exists, as recovery and degraded-mode behavior

### Dependency Graph

```text
Phase 1 Setup
  -> Phase 2 Foundational
    -> US1 Publish Query-Ready Relationship Data
      -> US2 Prevent Identity Conflicts from Polluting the Graph
      -> US3 Recover Safely from Partial Write or Indexing Problems
        -> Phase 6 Polish
```

### Parallel Opportunities

- `T003` can run in parallel with `T001` and `T002`
- `T005`, `T006`, `T008`, and `T009` can run in parallel after `T004`
- `T011` and `T012` can run in parallel for US1
- `T018` and `T019` can run in parallel for US2
- `T024` and `T025` can run in parallel for US3
- `T030` can run in parallel with `T031` once implementation is complete

---

## Parallel Example: User Story 1

```bash
# Launch User Story 1 tests together
Task: "T011 [US1] Add contract test for batch submission and validation-safe relationship query in tests/contract/player-relationship-graph/ingestion-and-query.contract.test.js"
Task: "T012 [US1] Add integration test for the ingest-index-query happy path in tests/integration/player-relationship-graph/us1-query-ready-ingestion.test.js"
```

## Parallel Example: User Story 2

```bash
# Launch User Story 2 tests together
Task: "T018 [US2] Add contract test for conflicted-record isolation and batch-status reporting in tests/contract/player-relationship-graph/identity-conflict.contract.test.js"
Task: "T019 [US2] Add integration test for duplicate/conflicting identity isolation in tests/integration/player-relationship-graph/us2-identity-conflict.test.js"
```

## Parallel Example: User Story 3

```bash
# Launch User Story 3 tests together
Task: "T024 [US3] Add contract test for retry-failures and degraded-indexing status interfaces in tests/contract/player-relationship-graph/recovery-and-lag.contract.test.js"
Task: "T025 [US3] Add integration test for partial-write recovery and lag read-mode behavior in tests/integration/player-relationship-graph/us3-recovery-and-lag.test.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Run `T011` and `T012` and confirm the graph ingests valid data and serves validation queries
5. Demo or review the MVP backend flow before moving to conflict and recovery behavior

### Incremental Delivery

1. Finish Setup + Foundational to establish the graph-maintenance base
2. Deliver User Story 1 as the first usable increment
3. Add User Story 2 to harden identity integrity without changing the MVP contract surface
4. Add User Story 3 to complete failure recovery and indexing-lag resilience
5. Finish with Polish tasks and full-suite validation

### Parallel Team Strategy

With multiple developers:

1. Complete Setup and Foundational tasks together
2. After User Story 1 is underway, one developer can focus on ingestion/query flow while another prepares US2 conflict tests and a third prepares US3 recovery tests
3. After US1 lands, US2 and US3 can proceed concurrently because they target different files and behaviors

---

## Notes

- [P] tasks touch different files and have no dependency on incomplete tasks
- `[US1]`, `[US2]`, and `[US3]` labels map directly to the user stories in `spec.md`
- Every story phase includes tests first, then implementation tasks
- No frontend implementation tasks are included because UC-37 is explicitly backend-only
- Include RBAC/auth checks, server-authoritative validation behavior, and traceability preservation in implementation reviews
