# Tasks: Prevent Duplicate Player Submissions (UC-45)

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/045-prevent-duplicate-submissions/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for changed interfaces.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize UC-45 implementation scaffolding and test layout.

- [X] T001 Create submission feature folder structure in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/` for `api/submissions`, `services`, and `realtime`.
- [X] T002 Create frontend submission state/component scaffolding for UC-45 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/state/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/submission/`.
- [X] T003 [P] Create UC-45 contract test files under `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/`.
- [X] T004 [P] Create UC-45 integration test files under `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared policy infrastructure required by all user stories.

**⚠️ CRITICAL**: No user story implementation begins before this phase completes.

- [X] T005 Implement submission request/response schema definitions in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissions/schema.js`.
- [X] T006 [P] Implement session and role guard middleware for submission endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/middleware/sessionAuth.js`.
- [X] T007 [P] Implement canonical player identity resolver adapter (D-001) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/canonicalPlayerResolver.js`.
- [X] T008 Implement match used-player reservation store (D-002) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/usedPlayerReservationStore.js`.
- [X] T009 Implement dependency policy evaluator and fail-closed fallback trigger (D-003) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/dependencyPolicyService.js`.
- [X] T010 Implement FR-015 conflict precedence utility (`serverAcceptedAt`, then lexicographic `submissionId`) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/conflictPrecedencePolicy.js`.
- [X] T011 [P] Implement realtime submission feedback publisher interface in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/submissionFeedbackPublisher.js`.
- [X] T012 Add UC-45 traceability helper document in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/045-prevent-duplicate-submissions/traceability.md`.

**Checkpoint**: Foundation complete - user stories can proceed.

---

## Phase 3: User Story 1 - Reject Duplicate Submissions (Priority: P1) 🎯 MVP

**Goal**: Reject duplicate submissions deterministically and preserve authoritative state.

**Independent Test**: Submit duplicate players (including near-simultaneous conflicts) and verify duplicate rejection, deterministic winner selection, and no progression mutation.

### Tests for User Story 1 (REQUIRED)

- [X] T013 [P] [US1] Add contract test for duplicate rejection response semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc45-duplicate-rejection.contract.test.js`.
- [X] T014 [P] [US1] Add integration test for duplicate rejection with unchanged state in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc45-duplicate-rejection.int.test.js`.
- [X] T015 [P] [US1] Add integration test for FR-015 deterministic tie-break behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc45-conflict-tiebreak.int.test.js`.

### Implementation for User Story 1

- [X] T016 [US1] Implement duplicate validation and rejection flow in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/submissionValidationService.js`.
- [X] T017 [US1] Implement duplicate submission API handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissions/postSubmission.js`.
- [X] T018 [US1] Implement conflict resolution record persistence in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/conflictResolutionStore.js`.
- [X] T019 [US1] Emit realtime duplicate rejection metadata in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/submissionFeedbackPublisher.js`.
- [X] T020 [US1] Implement frontend duplicate-rejection state handling in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/state/submissionFeedbackStore.ts`.

**Checkpoint**: US1 is independently functional and testable (MVP).

---

## Phase 4: User Story 2 - Accept Valid Non-Duplicate Moves (Priority: P2)

**Goal**: Accept valid non-duplicate submissions and commit match-wide reservation/progression updates.

**Independent Test**: Submit unused valid players and verify acceptance, reservation creation, and normal progression advancement.

### Tests for User Story 2 (REQUIRED)

- [X] T021 [P] [US2] Add contract test for accepted submission response semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc45-acceptance.contract.test.js`.
- [X] T022 [P] [US2] Add integration test for non-duplicate acceptance and reservation commit in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc45-non-duplicate-accept.int.test.js`.

### Implementation for User Story 2

- [X] T023 [US2] Implement acceptance path reservation commit in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/submissionValidationService.js`.
- [X] T024 [US2] Implement accepted submission API response and broadcast behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissions/postSubmission.js`.
- [X] T025 [US2] Implement accepted progression update handling in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/state/matchProgressStore.ts`.
- [X] T026 [US2] Implement progression snapshot checks for accepted/rejected boundaries in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/matchProgressSnapshotService.js`.

**Checkpoint**: US1 and US2 each pass independently.

---

## Phase 5: User Story 3 - Handle Cancel and Temporary Check Failure Safely (Priority: P3)

**Goal**: Support cancellation and fail-closed unavailable behavior with FR-016 structured guidance and dependency visibility.

**Independent Test**: Cancel before finalize and simulate dependency outages, then verify no state change, structured guidance semantics, and dependency/fallback outputs.

### Tests for User Story 3 (REQUIRED)

- [X] T027 [P] [US3] Add contract test for FR-016 unavailable guidance payload requirements in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc45-unavailable-guidance.contract.test.js`.
- [X] T028 [P] [US3] Add contract test for dependency-evaluation endpoint semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc45-dependency-evaluation.contract.test.js`.
- [X] T029 [P] [US3] Add integration test for cancel-before-finalize behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc45-cancel.int.test.js`.
- [X] T030 [P] [US3] Add integration test for D-001/D-002 fallback to fail-closed rejection in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc45-fallback.int.test.js`.

### Implementation for User Story 3

- [X] T031 [US3] Implement FR-016 guidance payload composer in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/unavailableGuidanceService.js`.
- [X] T032 [US3] Implement dependency evaluation query handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissions/getDependencyEvaluation.js`.
- [X] T033 [US3] Implement cancel submission endpoint behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissions/cancelSubmission.js`.
- [X] T034 [US3] Wire dependency policy checks into submission endpoint flow in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissions/postSubmission.js`.
- [X] T035 [US3] Implement frontend unavailable-guidance display component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/submission/UnavailableGuidanceBanner/UnavailableGuidanceBanner.tsx`.
- [X] T036 [P] [US3] Add component test for unavailable-guidance UI in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/submission/UnavailableGuidanceBanner/UnavailableGuidanceBanner.test.tsx`.
- [X] T037 [P] [US3] Add Storybook story for unavailable-guidance UI in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/submission/UnavailableGuidanceBanner/UnavailableGuidanceBanner.stories.tsx`.

**Checkpoint**: All user stories are independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize cross-story quality, documentation, and traceability outputs.

- [X] T038 [P] Add SC-006 latency verification integration test (>=200 events, p95 threshold assertion) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc45-duplicate-latency.int.test.js`.
- [X] T039 Implement latency measurement utility for duplicate-feedback timing in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/submissionLatencyMetricsService.js`.
- [X] T040 [P] Add CI workflow gate for UC-45 contract/integration suites in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/.github/workflows/ci.yml`.
- [X] T041 [P] Update frontend component documentation notes for UC-45 submission feedback components in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/submission/README.md`.
- [X] T042 [P] Update UC-45 contract documentation with final implementation-aligned fields in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/045-prevent-duplicate-submissions/contracts/duplicate-player-submission-api.md`.
- [X] T043 [P] Update validation runbook scenarios and metrics checks in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/045-prevent-duplicate-submissions/quickstart.md`.
- [X] T044 [P] Update story-level traceability matrix for delivered tasks/tests in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/045-prevent-duplicate-submissions/traceability.md`.
- [ ] T045 Execute full UC-45 contract, integration, and latency suites and record results in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md`.

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T046 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 (Setup): starts immediately.
- Phase 2 (Foundational): depends on Phase 1; blocks all story phases.
- Phase 3 (US1): depends on Phase 2.
- Phase 4 (US2): depends on Phase 2; may run in parallel with US1 after foundational completion.
- Phase 5 (US3): depends on Phase 2; may run in parallel with US1/US2 after foundational completion.
- Phase 6 (Polish): depends on completion of targeted user stories.

### User Story Dependencies

- **US1 (P1)**: no dependency on other stories after foundational tasks.
- **US2 (P2)**: no strict dependency on US1, but reuses shared submission flow files.
- **US3 (P3)**: no strict dependency on US1/US2, but reuses shared submission flow files.

### Story Completion Order (for incremental delivery)

1. US1 (MVP)
2. US2
3. US3

---

## Parallel Execution Examples

### User Story 1

- Run T013, T014, and T015 in parallel (different test files).
- Run T018 and T020 in parallel once T016 is underway (different backend/frontend files).

### User Story 2

- Run T021 and T022 in parallel (contract + integration test files).
- Run T025 and T026 in parallel after T023 starts (frontend state vs backend snapshot service).

### User Story 3

- Run T027, T028, T029, and T030 in parallel (independent test files).
- Run T032, T036, and T037 in parallel after T031 (backend endpoint vs frontend test/story files).

---

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate duplicate rejection determinism and unchanged-state behavior before expanding scope.

### Incremental Delivery

1. Deliver US1 as MVP.
2. Add US2 acceptance/reservation behavior.
3. Add US3 cancellation + unavailable/dependency fallback behavior.
4. Finish with Phase 6 polish and full-suite validation.

### Format Validation

All tasks in this file follow required checklist format:
- Checkbox prefix (`- [ ]`)
- Sequential Task IDs (`T001`..`T045`)
- `[P]` markers only for parallelizable tasks
- `[US#]` labels for user story tasks only
- Explicit absolute file paths in every task description
