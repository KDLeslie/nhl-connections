# Tasks: View Full Connection Path (UC-33)

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/`
**Prerequisites**: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/plan.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/spec.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/research.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/data-model.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/contracts/full-connection-path-api.md`

**Tests**: Contract tests and integration tests are required by plan/spec constitutional requirements.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently.

> Repo implementation note: this repository already used the existing solo-practice route, `singlePlayerPracticeClient`, and `CompletionResultPanel` instead of the planned `results/` subtree. Checked tasks below reflect equivalent implementation work completed in those established practice files.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create baseline feature scaffolding for backend/frontend and test suites.

- [X] T001 Create backend feature scaffolding for path-view APIs and services in `backend/src/api/practice/` and `backend/src/services/practice/`
- [ ] T002 Create frontend component subfolder scaffolding for results UI in `frontend/src/components/results/FullConnectionPathView/`, `frontend/src/components/results/FullConnectionPathUnavailableState/`, and `frontend/src/components/results/CompletedAttemptSummary/`
- [X] T003 [P] Create contract and integration test file scaffolding in `backend/tests/contract/full-connection-path.contract.test.js` and `backend/tests/integration/full-connection-path.integration.test.js`
- [ ] T004 [P] Create colocated frontend component test scaffolding in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.test.tsx`, `frontend/src/components/results/FullConnectionPathUnavailableState/FullConnectionPathUnavailableState.test.tsx`, and `frontend/src/components/results/CompletedAttemptSummary/CompletedAttemptSummary.test.tsx`
- [X] T005 [P] Create Storybook scaffolding for changed results components in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.stories.tsx`, `frontend/src/components/results/FullConnectionPathUnavailableState/FullConnectionPathUnavailableState.stories.tsx`, and `frontend/src/components/results/CompletedAttemptSummary/CompletedAttemptSummary.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared primitives that block all user stories.

**CRITICAL**: Complete this phase before any user story implementation.

- [ ] T006 Define shared backend path-view domain types for attempt/path/request states in `backend/src/models/pathViewModels.js`
- [ ] T007 [P] Add owner-attempt authorization middleware for completed-attempt access checks in `backend/src/middleware/attemptOwnership.js`
- [ ] T008 [P] Implement shared response/error mapping for full-path outcomes (`available`, `unavailable_invalid_or_incomplete`, `temporary_unavailable`) in `backend/src/api/practice/pathViewResponseMapper.js`
- [X] T009 Wire full-path route registration into practice API router in `backend/src/api/practice/index.js`
- [X] T010 [P] Implement frontend API client contract wrappers for GET/POST full-path endpoints in `frontend/src/services/fullConnectionPathApi.ts`
- [X] T011 [P] Add UC/SC/AT traceability map for this feature in `validations/traceability/uc33-view-full-connection-path.md`
- [ ] T012 [P] Create shared test fixtures for owned/non-owned attempts and edge-case payloads in `backend/tests/fixtures/fullConnectionPathFixtures.js`

**Checkpoint**: Foundational layer complete; user stories can proceed.

---

## Phase 3: User Story 1 - Show Complete Path After Valid Completion (Priority: P1) 🎯 MVP

**Goal**: Allow an owning player to retrieve and view the full authoritative ordered path with objective per-step readability semantics.

**Independent Test**: Request full path for a valid owned completed attempt and verify exact ordered sequence (including endpoints), explicit step indices, teammate context, owner-only access control, and edge-case consistency behavior.

### Tests for User Story 1

- [X] T013 [P] [US1] Add contract test for `GET /api/practice/single-player/attempts/{attemptId}/full-path` `200` response schema/ordering in `backend/tests/contract/full-connection-path.contract.test.js`
- [X] T014 [P] [US1] Add backend integration test for valid-owned attempt retrieval and repeated identical content in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T015 [P] [US1] Add contract and integration negative-path tests for non-owner attempt access denial in `backend/tests/contract/full-connection-path.contract.test.js` and `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T016 [P] [US1] Add backend integration test for direct two-player path endpoint inclusion/order in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T017 [P] [US1] Add backend integration test for completion-finalizing race semantics (no partial full-path output) in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T018 [P] [US1] Add backend integration test for rapid repeated full-path requests with consistent results in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T019 [P] [US1] Add component test for ordered full-sequence rendering and endpoint identification in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.test.tsx`
- [X] T020 [P] [US1] Add backend integration test verifying retrieval for a non-most-recent owned completed attempt in `backend/tests/integration/full-connection-path.integration.test.js`

### Implementation for User Story 1

- [X] T021 [US1] Implement authoritative full-path retrieval service for valid owned attempts in `backend/src/services/practice/fullConnectionPathService.js`
- [X] T022 [US1] Implement GET full-path controller with read-only guarantees and latency capture in `backend/src/api/practice/fullConnectionPathController.js`
- [X] T023 [US1] Expose GET full-path endpoint wiring with session and ownership middleware in `backend/src/api/practice/fullConnectionPathRoutes.js`
- [X] T024 [US1] Implement frontend path-view state service for load/success state handling in `frontend/src/services/fullConnectionPathViewService.ts`
- [X] T025 [US1] Implement full-path results component rendering complete visible sequence and endpoint identification in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.tsx`
- [X] T026 [US1] Integrate full-path trigger and reopen behavior in completed-attempt summary UI in `frontend/src/components/results/CompletedAttemptSummary/CompletedAttemptSummary.tsx`
- [X] T027 [US1] Implement Storybook scenarios for sequence/order/endpoint-identification states in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.stories.tsx`
- [X] T028 [US1] Implement Storybook scenario for summary-to-full-path trigger behavior in `frontend/src/components/results/CompletedAttemptSummary/CompletedAttemptSummary.stories.tsx`

**Checkpoint**: User Story 1 is independently functional and testable (MVP).

---

## Phase 4: User Story 2 - Handle Invalid or Incomplete Connection Requests (Priority: P2)

**Goal**: Provide clear, non-misleading unavailable behavior for invalid/incomplete attempts and distinct temporary-unavailable retry messaging.

**Independent Test**: Request full path for invalid/incomplete and temporary-failure scenarios, verify correct status/message separation, no partial path payload, and recoverable retry path.

### Tests for User Story 2

- [X] T029 [P] [US2] Add contract tests for `409 unavailable_invalid_or_incomplete` and `503 temporary_unavailable` response schemas in `backend/tests/contract/full-connection-path.contract.test.js`
- [X] T030 [P] [US2] Add backend integration tests for invalid/incomplete classification and no partial path leakage in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T031 [P] [US2] Add backend integration tests for temporary-retrieval classification and manual-retry recoverability in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T032 [P] [US2] Add component test for distinct unavailable vs temporary-unavailable messaging and retry action in `frontend/src/components/results/FullConnectionPathUnavailableState/FullConnectionPathUnavailableState.test.tsx`

### Implementation for User Story 2

- [X] T033 [US2] Implement attempt-eligibility and failure classification logic (`invalid_or_incomplete` vs recoverable temporary interruption) in `backend/src/services/practice/fullConnectionPathService.js`
- [X] T034 [US2] Implement controller response mapping for `409` and `503` contract semantics with `showPath=false` guarantees in `backend/src/api/practice/fullConnectionPathController.js`
- [X] T035 [US2] Add retrieval dependency interruption detection hooks for retry-eligible temporary failures in `backend/src/services/practice/pathRetrievalGateway.js`
- [X] T036 [US2] Implement unavailable-state presenter with non-misleading output and retry affordance in `frontend/src/components/results/FullConnectionPathUnavailableState/FullConnectionPathUnavailableState.tsx`
- [X] T037 [US2] Connect retry workflow and temporary-unavailable state transitions in `frontend/src/services/fullConnectionPathViewService.ts`
- [X] T038 [US2] Implement Storybook scenarios for invalid/incomplete and temporary-unavailable states in `frontend/src/components/results/FullConnectionPathUnavailableState/FullConnectionPathUnavailableState.stories.tsx`

**Checkpoint**: User Story 2 is independently functional and testable.

---

## Phase 5: User Story 3 - Cancel Path View Request (Priority: P3)

**Goal**: Allow cancel/close before or during display without mutating stored attempt/path state.

**Independent Test**: Start full-path retrieval/display, cancel before completion and during display, and verify return to prior flow with unchanged stored data.

### Tests for User Story 3

- [X] T039 [P] [US3] Add contract test for `POST /api/practice/single-player/attempts/{attemptId}/full-path/close` `200` response semantics in `backend/tests/contract/full-connection-path.contract.test.js`
- [X] T040 [P] [US3] Add backend integration tests for pre-display cancel and during-display close with non-mutating guarantees in `backend/tests/integration/full-connection-path.integration.test.js`
- [X] T041 [P] [US3] Add component test for cancel/close transitions in loading and displayed states in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.test.tsx`

### Implementation for User Story 3

- [X] T042 [US3] Implement close-path request handler with `stateChanged=false` read-only semantics in `backend/src/api/practice/fullConnectionPathController.js`
- [X] T043 [US3] Expose POST close endpoint and middleware chain in `backend/src/api/practice/fullConnectionPathRoutes.js`
- [X] T044 [US3] Implement frontend cancel/close actions for loading and displayed states in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.tsx`
- [X] T045 [US3] Implement view teardown and prior-state restoration behavior in `frontend/src/services/fullConnectionPathViewService.ts`
- [X] T046 [US3] Add Storybook interaction states for close/cancel behavior in `frontend/src/components/results/FullConnectionPathView/FullConnectionPathView.stories.tsx`

**Checkpoint**: User Story 3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final hardening, metrics verification, and documentation updates.

- [ ] T047 [P] Add SC-007 latency distribution integration test/reporting for 300 valid requests in `backend/tests/integration/full-connection-path.performance.integration.test.js`
- [ ] T048 [P] Execute SC-006 usability validation (>=20 players, >=90% first-view start/end identification) and record evidence in `validations/usability/uc33-sc006-results.md`
- [X] T049 [P] Add CI workflow/update task to run UC-33 contract/integration/component tests on push/PR in `.github/workflows/ci.yml`
- [X] T050 [P] Update player-facing feature guidance for full-path scope and unavailable semantics in `README.md`
- [X] T051 [P] Update quickstart validation checklist with implementation-specific commands and evidence paths in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/033-view-connection-path/quickstart.md`
- [X] T052 Run full verification suite and capture output summary in `validations/test-results/uc33-full-connection-path.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T053 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1) has no dependencies.
- Foundational (Phase 2) depends on Setup and blocks all user stories.
- User Story phases (Phases 3-5) depend on Foundational completion.
- Polish (Phase 6) depends on completion of all targeted user stories.

### User Story Dependency Graph

- US1 (P1) is the MVP and does not depend on other user stories.
- US2 (P2) depends on Foundational only; it extends unavailable/retry behavior on top of US1 primitives.
- US3 (P3) depends on Foundational only; it extends close/cancel lifecycle on top of US1 primitives.
- Recommended completion order: `US1 -> US2 -> US3`.

### Within-Story Execution Rules

- Write and run tests before implementation tasks in each story.
- Backend service logic before controller/route wiring.
- Frontend state/service wiring before final UI integration.

---

## Parallel Execution Examples

### User Story 1

```bash
# Parallel test authoring
T013 + T014 + T015 + T016 + T017 + T018 + T019

# Parallel implementation after service/controller baseline exists
T024 + T025 + T026 + T027
```

### User Story 2

```bash
# Parallel test authoring
T028 + T029 + T030 + T031

# Parallel implementation after classification baseline exists
T034 + T035 + T037
```

### User Story 3

```bash
# Parallel test authoring
T038 + T039 + T040

# Parallel implementation after backend close semantics are in place
T043 + T044 + T045
```

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate US1 independently using T013-T019 before expanding scope.

### Incremental Delivery

1. Deliver MVP with US1 full-path view.
2. Add US2 unavailable/error semantics with retry behavior.
3. Add US3 cancel/close lifecycle behavior.
4. Run polish/performance/usability/documentation tasks.

### Team Parallelization

1. Team completes Setup + Foundational together.
2. One engineer drives backend service/controller tasks while another handles frontend state/view tasks within each story.
3. Contract/integration/component tests marked `[P]` can be authored concurrently per story.

---

## Notes

- All tasks use strict checklist format: `- [ ] T### [P?] [US?] Description with file path`.
- `[US#]` labels are used only for user-story phase tasks.
- Tasks are designed so each user story is independently implementable and verifiable.
