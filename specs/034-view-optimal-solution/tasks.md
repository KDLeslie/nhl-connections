# Tasks: View Optimal Solution (UC-34)

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/034-view-optimal-solution/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for API contract changes.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize feature scaffolding and shared wiring for UC-34.

- [ ] T001 Create UC-34 backend/frontend scaffolding directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/`
- [ ] T002 [P] Add route mount placeholder for optimal-solution endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/index.js`
- [ ] T003 [P] Add frontend service placeholder for optimal-solution APIs in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/optimalSolutionService.ts`
- [ ] T004 [P] Create contract and integration test file stubs for UC-34 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/optimal-solution-api.contract.test.js` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/optimal-solution-flow.integration.test.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared domain and policy infrastructure required by all user stories.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T005 Implement shared optimal-solution domain model definitions (request states, failure reasons, policy constants) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/optimal-solution.model.js`
- [ ] T006 [P] Implement ownership-check and non-disclosure helper utilities in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/ownership-policy.service.js`
- [ ] T007 [P] Implement FR-015 conformance policy evaluator (rolling window, 95% under 1000ms) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/slo-policy.service.js`
- [ ] T008 Implement shared DTO/response builders for available/unavailable/temporary/denied/closed outcomes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/dto/optimal-solution-response.dto.js`
- [ ] T009 Define traceability mapping comments for UC-34 FR IDs in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/traceability.md`
- [ ] T010 Wire foundational optimal-solution services into route initialization in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/optimal-solution.routes.js`

**Checkpoint**: Foundation ready; user story work can now proceed.

---

## Phase 3: User Story 1 - View Verified Optimal Path (Priority: P1) 🎯 MVP

**Goal**: Enable owner-authorized players to view valid minimum-length optimal paths with strict ownership-denied non-disclosure semantics.

**Independent Test**: Request optimal solution for owned completed games and verify minimum-length valid path display; request non-owned game and verify explicit access-denied response with no path content/metadata.

### Tests for User Story 1 (REQUIRED) ⚠️

- [ ] T011 [P] [US1] Add contract test for `GET /optimal-solution` available response schema and tied-minimum-path acceptance semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/optimal-solution-api.contract.test.js`
- [ ] T012 [P] [US1] Add contract test for ownership-denied `403` non-disclosure schema in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/optimal-solution-api.contract.test.js`
- [ ] T013 [P] [US1] Add integration test for owned completed-game optimal path retrieval including tied minimum-length path cases and teammate/minimum-length validity in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/optimal-solution-flow.integration.test.js`
- [X] T014 [P] [US1] Add frontend component test for ordered optimal path rendering in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.test.tsx`

### Implementation for User Story 1

- [X] T015 [P] [US1] Implement backend retrieval workflow for owned completed games in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/optimal-solution.service.js`
- [X] T016 [P] [US1] Implement minimum-length, adjacent-teammate validation, and tie-case acceptance policy logic in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/optimal-path-validation.service.js`
- [ ] T017 [US1] Implement `GET /optimal-solution` controller path for available responses in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/controllers/optimal-solution.controller.js`
- [ ] T018 [US1] Implement explicit ownership-denied (`403`) handling with non-disclosure fields in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/controllers/optimal-solution.controller.js`
- [X] T019 [P] [US1] Implement frontend API client mapping for available and access-denied responses in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/optimalSolutionService.ts`
- [X] T020 [US1] Implement optimal solution display component with numbered sequence and explicit start/end labels in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx`
- [ ] T021 [US1] Add access-denied UI state with no leaked path metadata and clear player-facing denial guidance in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx`

**Checkpoint**: User Story 1 is independently functional and testable.

---

## Phase 4: User Story 2 - Handle Unavailable Optimal Solution (Priority: P2)

**Goal**: Provide clear unavailable and temporary-unavailable outcomes with retry guidance and FR-015 aggregate policy measurement semantics.

**Independent Test**: Trigger unavailable and temporary-unavailable retrieval outcomes, confirm distinct feedback and no partial output, and verify policy-window conformance calculations over valid available responses.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T022 [P] [US2] Add contract test for `409 unavailable` response semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/optimal-solution-api.contract.test.js`
- [X] T023 [P] [US2] Add contract test for `503 temporary_unavailable` retry-eligible response semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/optimal-solution-api.contract.test.js`
- [ ] T024 [P] [US2] Add integration test for unavailable vs temporary-unavailable classification in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/optimal-solution-flow.integration.test.js`
- [ ] T025 [P] [US2] Add integration test for FR-015 rolling-window conformance evaluation in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/optimal-solution-flow.integration.test.js`

### Implementation for User Story 2

- [ ] T026 [US2] Implement unavailable and temporary-recoverable classification flow in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/optimal-solution.service.js`
- [ ] T027 [US2] Implement temporary-unavailable retry guidance and response mapping in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/controllers/optimal-solution.controller.js`
- [ ] T028 [US2] Implement FR-015 rolling-window aggregation and pass/fail evaluation in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/slo-policy.service.js`
- [X] T029 [P] [US2] Add frontend unavailable and temporary-unavailable UI states in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx`
- [X] T030 [US2] Add frontend retry action wiring for temporary-unavailable state in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx`

**Checkpoint**: User Stories 1 and 2 are independently functional and testable.

---

## Phase 5: User Story 3 - Cancel Optimal Solution View (Priority: P3)

**Goal**: Allow deterministic pre-display cancel and during-display close behavior with guaranteed non-mutation of completed-game results.

**Independent Test**: Cancel before display and close during display; verify no stale solution appears and completed-game data remains unchanged.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T031 [P] [US3] Add contract test for `POST /optimal-solution/close` response semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/optimal-solution-api.contract.test.js`
- [ ] T032 [P] [US3] Add integration test for pre-display cancel and during-display close behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/optimal-solution-flow.integration.test.js`
- [ ] T033 [P] [US3] Add frontend component test for close/cancel state transitions in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.test.tsx`

### Implementation for User Story 3

- [ ] T034 [US3] Implement close/cancel service operation with non-mutating guarantees in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/optimal-solution.service.js`
- [ ] T035 [US3] Implement `POST /optimal-solution/close` controller and route behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/controllers/optimal-solution.controller.js`
- [ ] T036 [US3] Implement frontend cancel/close interaction flow returning to prior state in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx`

**Checkpoint**: All user stories are independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final quality, traceability, and documentation updates across stories.

- [X] T037 [P] Update player-facing guidance text explaining optimal solution and unavailable outcomes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/034-view-optimal-solution/quickstart.md`
- [X] T038 [P] Create or update Storybook scenarios for available/unavailable/temporary_unavailable/access_denied/closed states in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.stories.tsx`
- [ ] T039 Run full UC-34 test suite and capture SC-006 usability evidence (>=20 participants, >=90% first-view identification) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/034-view-optimal-solution/quickstart.md`
- [ ] T040 Update FR-to-test traceability and constitutional compliance evidence (CR-005/CR-006/CR-007) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/034-view-optimal-solution/contracts/optimal-solution-api.md` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/034-view-optimal-solution/quickstart.md`
- [ ] T041 [P] Apply source-file purpose comments and function-level documentation updates in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/optimal-solution.service.js`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/optimal-solution/optimal-path-validation.service.js`, and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.tsx`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T042 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; can start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2 completion.
- **Phase 4 (US2)**: Depends on Phase 2 completion; can run in parallel with US1 after foundation, with recommended merge order US1 then US2.
- **Phase 5 (US3)**: Depends on Phase 2 completion; can run in parallel with US1/US2 after foundation, with recommended merge order US1 then US2 then US3.
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: No dependencies on other user stories; forms MVP.
- **US2 (P2)**: Independent from US3; integrates with US1 retrieval flow.
- **US3 (P3)**: Independent cancel/close flow; uses shared retrieval service and UI state.

### Within Each User Story

- Write tests first and verify they fail.
- Implement service/model logic before controller wiring.
- Implement backend behavior before frontend state integration.
- Confirm story-level independent test criteria before moving forward.

### Parallel Opportunities

- Setup: T002, T003, T004 can run in parallel after T001.
- Foundational: T006 and T007 can run in parallel after T005.
- US1: T011-T014 can run in parallel; T015 and T016 can run in parallel.
- US2: T022-T025 can run in parallel; T029 can run in parallel with T026-T028 once response shapes are stable.
- US3: T031-T033 can run in parallel.
- Polish: T037, T038, and T041 can run in parallel.

---

## Parallel Example: User Story 1

```bash
# Run US1 tests in parallel
Task: "T011 [US1] Contract test for available response schema in backend/tests/contract/optimal-solution-api.contract.test.js"
Task: "T012 [US1] Contract test for ownership-denied non-disclosure schema in backend/tests/contract/optimal-solution-api.contract.test.js"
Task: "T013 [US1] Integration test for owned retrieval and path validity in backend/tests/integration/optimal-solution-flow.integration.test.js"
Task: "T014 [US1] Frontend ordered-path rendering test in frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.test.tsx"

# Run US1 backend model/service work in parallel
Task: "T015 [US1] Implement retrieval workflow in backend/src/services/optimal-solution/optimal-solution.service.js"
Task: "T016 [US1] Implement path validation logic in backend/src/services/optimal-solution/optimal-path-validation.service.js"
```

## Parallel Example: User Story 2

```bash
# Run US2 tests in parallel
Task: "T022 [US2] Contract test for 409 unavailable response in backend/tests/contract/optimal-solution-api.contract.test.js"
Task: "T023 [US2] Contract test for 503 temporary_unavailable response in backend/tests/contract/optimal-solution-api.contract.test.js"
Task: "T024 [US2] Integration classification test in backend/tests/integration/optimal-solution-flow.integration.test.js"
Task: "T025 [US2] FR-015 rolling-window conformance test in backend/tests/integration/optimal-solution-flow.integration.test.js"
```

## Parallel Example: User Story 3

```bash
# Run US3 tests in parallel
Task: "T031 [US3] Contract test for close endpoint in backend/tests/contract/optimal-solution-api.contract.test.js"
Task: "T032 [US3] Integration test for cancel/close behavior in backend/tests/integration/optimal-solution-flow.integration.test.js"
Task: "T033 [US3] Frontend close/cancel component test in frontend/src/components/results/OptimalSolutionView/OptimalSolutionView.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup).
2. Complete Phase 2 (Foundational).
3. Complete Phase 3 (US1).
4. Validate US1 independently via owned retrieval, path validity, and non-owner non-disclosure denial tests.

### Incremental Delivery

1. Deliver MVP with US1.
2. Add US2 unavailable/temporary-unavailable and FR-015 conformance behavior.
3. Add US3 cancel/close lifecycle behavior.
4. Finish with polish tasks and full quickstart validation.

### Parallel Team Strategy

1. Team completes Setup and Foundational phases together.
2. After foundation:
   - Developer A: US1 backend + contract tests
   - Developer B: US2 behavior + policy conformance tests
   - Developer C: US3 cancel flow + frontend interaction tests
3. Merge by story checkpoints with independent validation evidence.
