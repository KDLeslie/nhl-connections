# Tasks: Refresh NHL Connection Data Daily

**Input**: Design documents from `/specs/038-daily-connection-refresh/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create backend refresh feature folders and placeholders in backend/src/jobs/datasetRefresh/, backend/src/services/datasetRefresh/, backend/src/models/datasetRefresh/, backend/src/api/admin/datasetRefresh/, backend/src/validation/datasetVersion/, tests/contract/datasetRefresh/, and tests/integration/datasetRefresh/
- [ ] T002 Configure dataset refresh environment variables and example entries in backend/src/config/env.js and .env.example
- [ ] T003 [P] Add refresh feature documentation anchors and file-purpose headers in backend/src/jobs/datasetRefresh/index.js, backend/src/services/datasetRefresh/index.js, backend/src/models/datasetRefresh/index.js, and backend/src/api/admin/datasetRefresh/index.js

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Implement shared refresh-run entities and persistence interfaces in backend/src/models/datasetRefresh/DailyRefreshRun.js, backend/src/models/datasetRefresh/CandidateDatasetVersion.js, backend/src/models/datasetRefresh/PublishedDatasetVersion.js, backend/src/models/datasetRefresh/MatchValidationBinding.js, and backend/src/models/datasetRefresh/RefreshFailureAlert.js
- [ ] T005 [P] Implement refresh-run repository and dataset-version repository abstractions in backend/src/services/datasetRefresh/refreshRunRepository.js and backend/src/services/datasetRefresh/datasetVersionRepository.js
- [ ] T006 [P] Implement privileged refresh access middleware for admin and backend service callers in backend/src/api/admin/datasetRefresh/refreshAuthorization.js and backend/src/validation/datasetVersion/internalCallerAuthorization.js
- [ ] T007 [P] Implement shared refresh status/error response builders in backend/src/api/admin/datasetRefresh/refreshResponseMapper.js and backend/src/api/admin/datasetRefresh/refreshErrorMapper.js
- [ ] T008 Implement traceability mapping for UC-38 artifacts in backend/src/services/datasetRefresh/traceabilityMap.js
- [ ] T009 Implement shared dataset-binding service for authoritative match version routing in backend/src/validation/datasetVersion/datasetBindingService.js

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Publish a Fresh Daily Dataset (Priority: P1) 🎯 MVP

**Goal**: Publish a validated daily NHL relationship dataset from the scheduled refresh flow, including no-change successful runs.

**Independent Test**: Trigger the scheduled refresh with eligible source changes and separately with no qualifying changes, then verify successful fetch/validate/apply/check/publish behavior and recorded no-change success behavior without relying on other stories.

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T010 [P] [US1] Add contract tests for scheduled refresh start and refresh status responses in tests/contract/datasetRefresh/dailyRefreshRun.contract.test.js
- [ ] T011 [P] [US1] Add integration tests for successful publication and no-change completion in tests/integration/datasetRefresh/publishDailyDataset.integration.test.js

### Implementation for User Story 1

- [ ] T012 [P] [US1] Implement source-ingestion client and source cutoff handling in backend/src/services/datasetRefresh/sourceIngestionClient.js
- [ ] T013 [P] [US1] Implement source normalization and validation service in backend/src/services/datasetRefresh/sourceNormalizationService.js
- [ ] T014 [P] [US1] Implement candidate dataset assembly and quality-gate orchestration in backend/src/services/datasetRefresh/candidateDatasetService.js
- [ ] T015 [US1] Implement scheduled refresh orchestration job in backend/src/jobs/datasetRefresh/runScheduledDatasetRefresh.js
- [ ] T016 [US1] Implement published dataset promotion and no-change completion logic in backend/src/services/datasetRefresh/datasetPublicationService.js
- [ ] T017 [US1] Implement admin/internal refresh start endpoint with scheduled and manual-recovery trigger handling in backend/src/api/admin/datasetRefresh/startDailyRefreshRunController.js
- [ ] T018 [US1] Implement refresh status endpoint in backend/src/api/admin/datasetRefresh/getDailyRefreshRunStatusController.js
- [ ] T019 [US1] Add run metadata capture and active-dataset state reporting in backend/src/services/datasetRefresh/refreshRunAuditService.js

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Keep the Last Safe Dataset During Refresh Failures (Priority: P2)

**Goal**: Preserve the last known good dataset during fetch failures, malformed-source failures, and integrity-check publication failures with operator-visible alerts and status.

**Independent Test**: Simulate source unavailability and candidate integrity failure, then verify retry handling, failed-run recording, operator-visible alerts, and authoritative fallback to the last known good dataset.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T020 [P] [US2] Add contract tests for failed refresh status and fallback visibility in tests/contract/datasetRefresh/dailyRefreshFailure.contract.test.js
- [ ] T021 [P] [US2] Add integration tests for fetch retry exhaustion, malformed-source rejection, and integrity-blocked publication in tests/integration/datasetRefresh/fallbackOnRefreshFailure.integration.test.js

### Implementation for User Story 2

- [ ] T022 [P] [US2] Implement refresh retry policy and retry exhaustion handling in backend/src/services/datasetRefresh/refreshRetryPolicy.js
- [ ] T023 [P] [US2] Implement malformed-source and unsafe-candidate failure handling in backend/src/services/datasetRefresh/sourceFailureClassifier.js
- [ ] T024 [P] [US2] Implement refresh failure alert creation and lifecycle handling in backend/src/services/datasetRefresh/refreshFailureAlertService.js
- [ ] T025 [US2] Extend scheduled refresh orchestration with fallback preservation and failure classification in backend/src/jobs/datasetRefresh/runScheduledDatasetRefresh.js
- [ ] T026 [US2] Extend refresh status mapping with failure reason, alert state, active dataset version fields, and last-known-good visibility in backend/src/api/admin/datasetRefresh/refreshResponseMapper.js
- [ ] T027 [US2] Persist and expose failure alerts, fallback dataset state, publication time, source cutoff, and confirming refresh-run metadata in backend/src/services/datasetRefresh/refreshRunAuditService.js

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Preserve Match Consistency During Overlapping Updates (Priority: P3)

**Goal**: Keep active matches pinned to one authoritative dataset version while allowing newly eligible matches to adopt a newer published version after refresh completion.

**Independent Test**: Start active matches before refresh publication, publish a newer dataset during overlap, and verify existing matches retain their original binding while new matches receive the newer dataset without mixed-version outcomes.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T028 [P] [US3] Add contract tests for active-dataset inspection and binding-preservation responses in tests/contract/datasetRefresh/activeDatasetSelection.contract.test.js
- [ ] T029 [P] [US3] Add integration tests for overlap-safe binding and new-match adoption in tests/integration/datasetRefresh/preserveMatchConsistency.integration.test.js

### Implementation for User Story 3

- [ ] T030 [P] [US3] Implement match validation binding persistence and release logic in backend/src/validation/datasetVersion/matchValidationBindingRepository.js
- [ ] T031 [P] [US3] Implement active-dataset selection service for active and new match contexts in backend/src/validation/datasetVersion/getActiveValidationDatasetService.js
- [ ] T032 [US3] Extend dataset publication service to coordinate overlap-safe activation of newly published datasets in backend/src/services/datasetRefresh/datasetPublicationService.js
- [ ] T033 [US3] Implement internal active-dataset inspection endpoint in backend/src/validation/datasetVersion/getActiveValidationDatasetController.js
- [ ] T034 [US3] Integrate match-binding lifecycle transitions with authoritative validation flows in backend/src/validation/datasetVersion/datasetBindingService.js
- [ ] T035 [US3] Implement freshness and publication-timing metric evaluation for the 24-hour staleness window and 30-minute publication target in backend/src/services/datasetRefresh/datasetRefreshMetricsService.js

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T036 [P] Add quickstart-aligned execution notes and operational verification guidance in specs/038-daily-connection-refresh/quickstart.md
- [ ] T037 Update feature documentation and implementation traceability notes in specs/038-daily-connection-refresh/plan.md, specs/038-daily-connection-refresh/spec.md, and backend/src/services/datasetRefresh/traceabilityMap.js
- [ ] T038 [P] Add shared contract/integration test execution wiring for dataset refresh coverage in tests/contract/datasetRefresh/index.test.js and tests/integration/datasetRefresh/index.test.js
- [ ] T039 Add purpose headers and function-level documentation to touched backend refresh files in backend/src/jobs/datasetRefresh/runScheduledDatasetRefresh.js, backend/src/services/datasetRefresh/datasetPublicationService.js, backend/src/services/datasetRefresh/refreshRunAuditService.js, backend/src/services/datasetRefresh/datasetRefreshMetricsService.js, and backend/src/validation/datasetVersion/datasetBindingService.js
- [ ] T040 Run `npm test && npm run lint` and record UC-38 execution evidence in validations/checklists.md, validations/plans.md, and validations/specifications.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - US1 starts first as the MVP implementation slice
  - US2 depends functionally on US1 refresh orchestration and publication surfaces
  - US3 depends functionally on US1 publication surfaces and foundational dataset-binding infrastructure
  - US2 and US3 may overlap only after the shared US1 surfaces they extend are stable enough to avoid blocking file contention
- **Polish (Phase 6)**: Depends on all desired user stories being complete
- **CI validation (T040)**: Depends on all implementation and test tasks being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - MVP and no dependencies on other stories
- **User Story 2 (P2)**: Can start after User Story 1 core refresh orchestration is in place because it extends failure/fallback behavior on the same refresh lifecycle
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) and should merge after User Story 1 publication behavior is stable; independently testable once dataset publication and binding services exist

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Models/repositories before services
- Services before controllers/endpoints
- Core implementation before cross-story integration
- Story complete before moving to lower-priority polish for that story

### Parallel Opportunities

- **Setup**: T003 can run in parallel with T002 after T001 starts the folder structure
- **Foundational**: T005, T006, and T007 can run in parallel after T004; T009 can proceed in parallel once T004 exists
- **US1**: T010 and T011 can run in parallel; T012, T013, and T014 can run in parallel; T017 and T018 can run in parallel after T015/T016 stabilize
- **US2**: T020 and T021 can run in parallel; T022, T023, and T024 can run in parallel
- **US3**: T028 and T029 can run in parallel; T030 and T031 can run in parallel
- **Polish**: T036 and T038 can run in parallel; T039 can run after the main implementation files stabilize

**Shared-surface note**: US2 and US3 both extend backend refresh publication and dataset-routing surfaces introduced by US1, so they should not be treated as fully parallel story tracks until those shared files stabilize.

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Add contract tests for scheduled refresh start and refresh status responses in tests/contract/datasetRefresh/dailyRefreshRun.contract.test.js"
Task: "Add integration tests for successful publication and no-change completion in tests/integration/datasetRefresh/publishDailyDataset.integration.test.js"

# Launch all core services for User Story 1 together:
Task: "Implement source-ingestion client and source cutoff handling in backend/src/services/datasetRefresh/sourceIngestionClient.js"
Task: "Implement source normalization and validation service in backend/src/services/datasetRefresh/sourceNormalizationService.js"
Task: "Implement candidate dataset assembly and quality-gate orchestration in backend/src/services/datasetRefresh/candidateDatasetService.js"
```

## Parallel Example: User Story 2

```bash
# Launch all tests for User Story 2 together:
Task: "Add contract tests for failed refresh status and fallback visibility in tests/contract/datasetRefresh/dailyRefreshFailure.contract.test.js"
Task: "Add integration tests for fetch retry exhaustion, malformed-source rejection, and integrity-blocked publication in tests/integration/datasetRefresh/fallbackOnRefreshFailure.integration.test.js"

# Launch failure-handling services together:
Task: "Implement refresh retry policy and retry exhaustion handling in backend/src/services/datasetRefresh/refreshRetryPolicy.js"
Task: "Implement malformed-source and unsafe-candidate failure handling in backend/src/services/datasetRefresh/sourceFailureClassifier.js"
Task: "Implement refresh failure alert creation and lifecycle handling in backend/src/services/datasetRefresh/refreshFailureAlertService.js"
```

## Parallel Example: User Story 3

```bash
# Launch all tests for User Story 3 together:
Task: "Add contract tests for active-dataset inspection and binding-preservation responses in tests/contract/datasetRefresh/activeDatasetSelection.contract.test.js"
Task: "Add integration tests for overlap-safe binding and new-match adoption in tests/integration/datasetRefresh/preserveMatchConsistency.integration.test.js"

# Launch dataset-binding components together:
Task: "Implement match validation binding persistence and release logic in backend/src/validation/datasetVersion/matchValidationBindingRepository.js"
Task: "Implement active-dataset selection service for active and new match contexts in backend/src/validation/datasetVersion/getActiveValidationDatasetService.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test successful publication and no-change completion independently
5. Demo or review the refresh lifecycle MVP

### Incremental Delivery

1. Complete Setup + Foundational → foundation ready
2. Add User Story 1 → test independently → MVP ready
3. Add User Story 2 → test fallback behavior independently → demo reliability increment
4. Add User Story 3 → test overlap-safe routing independently → demo full UC-38 behavior
5. Finish with polish and shared validation updates

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 publication flow
3. After US1 shared publication surfaces stabilize:
   - Developer B: User Story 2 failure/fallback flow
   - Developer C: User Story 3 overlap binding flow
4. Merge in priority order after each story passes its independent tests

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Contract and integration tests are included per story because the plan and constitution require them
- Include RBAC/auth checks, server-authoritative dataset routing, and traceability updates during implementation
- Avoid cross-story changes that break independent testing of US1, US2, or US3
