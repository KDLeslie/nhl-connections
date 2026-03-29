# Tasks: View Number of Steps in Solution (UC-31)

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/031-view-solution-steps/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for the solution-details API contract.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Every task includes an exact file path

## Path Conventions

- Web app paths from plan.md: `backend/src/`, `frontend/src/`, `backend/tests/`, `frontend/tests/`, `tests/contract/`, `tests/integration/`

## Implementation Note

- UC-31 shipped through the existing UC-30 single-player practice state and completion-result surfaces rather than the draft `solution-details` filenames generated during planning.
- Equivalent implementation lives in `backend/src/api/practice/getSinglePlayerPracticeState.js`, `backend/src/practice/services/completionResultService.js`, `frontend/src/services/practice/singlePlayerPracticeClient.ts`, `frontend/src/components/practice/CompletionResultPanel/*`, and `frontend/src/pages/practice/SinglePlayerPracticePage.tsx`.
- Task completion below reflects that existing implementation plus the UC-31-specific tests, documentation, and CI updates completed on 2026-03-29.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize feature scaffolding and baseline files for UC-31 implementation.

- [X] T001 Create backend route stub for solution-details in `backend/src/api/practice/solutionDetailsRoutes.js`
- [X] T002 [P] Create backend service stub for solution-details retrieval in `backend/src/services/practice/solutionDetailsService.js`
- [X] T003 [P] Create frontend service client stub for solution-details requests in `frontend/src/services/solutionDetailsClient.ts`
- [X] T004 [P] Create frontend solution-details display component scaffold in `frontend/src/components/solution-details/SolutionDetailsPanel.tsx`
- [X] T005 [P] Create Storybook story scaffold for solution-details component in `frontend/src/components/solution-details/SolutionDetailsPanel.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared prerequisites required by all user stories.

**⚠️ CRITICAL**: No user story implementation starts before this phase completes.

- [X] T006 Define shared availability and guidance constants in `backend/src/services/practice/solutionDetailsConstants.js`
- [X] T007 [P] Add attempt-ownership guard for solution-details route in `backend/src/middleware/attemptOwnershipGuard.js`
- [X] T008 [P] Add request-condition-signature helper for repeated-read consistency in `backend/src/services/practice/readConditionSignature.js`
- [X] T009 Add solution-details response schema validation utilities in `backend/src/validation/solutionDetailsSchemas.js`
- [X] T010 [P] Add traceability mapping notes for UC/SC/AT and FR-010..FR-015 in `specs/031-view-solution-steps/contracts/solution-step-details-api.md`
- [X] T011 Add feature-level logging hooks for solution-details read attempts in `backend/src/services/practice/solutionDetailsTelemetry.js`

**Checkpoint**: Foundation complete; user story phases can proceed.

---

## Phase 3: User Story 1 - View Step Count After Completion (Priority: P1) 🎯 MVP

**Goal**: Show accurate, labeled step count for valid completed attempts with immediate availability and bounded retry.

**Independent Test**: Complete a valid attempt, request solution details, and verify labeled step count equals stored path-derived count with 500 ms target in normal conditions.

### Tests for User Story 1 (REQUIRED) ⚠️

- [X] T012 [P] [US1] Add contract test for available response payload and positive integer step count in `tests/contract/uc31_solution_details_available.contract.test.js`
- [X] T013 [P] [US1] Add integration test for valid completion showing correct labeled step count in `tests/integration/uc31_view_steps_valid.integration.test.js`
- [X] T014 [P] [US1] Add integration test for immediate post-completion request and bounded retry success/timeout behavior in `tests/integration/uc31_retry_window.integration.test.js`

### Implementation for User Story 1

- [X] T015 [P] [US1] Implement path-derived positive step-count computation (`>=1`) in `backend/src/services/practice/solutionDetailsService.js`
- [X] T016 [US1] Implement bounded auto-retry logic (max 1 second) for temporary unreadable completion data in `backend/src/services/practice/solutionDetailsService.js`
- [X] T017 [US1] Implement `GET /api/practice/single-player/{attemptId}/solution-details` available-path handling in `backend/src/api/practice/solutionDetailsRoutes.js`
- [X] T018 [US1] Wire backend route registration for solution-details endpoint in `backend/src/api/index.js`
- [X] T019 [US1] Implement frontend request/response mapping for available payload in `frontend/src/services/solutionDetailsClient.ts`
- [X] T020 [US1] Implement labeled step-count UI rendering (`Your Steps: N`) in `frontend/src/components/solution-details/SolutionDetailsPanel.tsx`
- [X] T021 [P] [US1] Add component test for available labeled step rendering in `frontend/src/components/solution-details/SolutionDetailsPanel.test.tsx`
- [X] T022 [P] [US1] Implement Storybook story for available step-count state in `frontend/src/components/solution-details/SolutionDetailsPanel.stories.tsx`

**Checkpoint**: US1 is independently functional and testable.

---

## Phase 4: User Story 2 - Get Clear Feedback When Step Count Is Unavailable (Priority: P2)

**Goal**: Return explicit unavailable guidance (without numeric step count) for invalid/incomplete/missing/timeout outcomes.

**Independent Test**: Request solution details for invalid/incomplete/missing or retry-timeout states and verify unavailable reason response with no numeric count.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T023 [P] [US2] Add contract test for unavailable invalid/incomplete/missing response schema in `tests/contract/uc31_solution_details_unavailable.contract.test.js`
- [X] T024 [P] [US2] Add contract test for retry-timeout unavailable response (`503`, `retryWindowMs=1000`) in `tests/contract/uc31_solution_details_timeout.contract.test.js`
- [X] T025 [P] [US2] Add integration test for invalid/incomplete attempts showing unavailable message and no count in `tests/integration/uc31_unavailable_invalid_incomplete.integration.test.js`
- [X] T026 [P] [US2] Add integration test for unauthorized/cross-session solution-details access rejection in `tests/integration/uc31_solution_details_authz.integration.test.js`

### Implementation for User Story 2

- [X] T027 [US2] Implement unavailable-reason classification mapping (`unavailable_invalid`, `unavailable_incomplete`, `unavailable_missing`, `unavailable_timeout`) in `backend/src/services/practice/solutionDetailsService.js`
- [X] T028 [US2] Implement unavailable response semantics and status codes (`409`/`503`) in `backend/src/api/practice/solutionDetailsRoutes.js`
- [X] T029 [US2] Enforce `stepCount=null` and unavailable guidance class in response schema validation in `backend/src/validation/solutionDetailsSchemas.js`
- [X] T030 [US2] Implement frontend unavailable-state message mapping in `frontend/src/components/solution-details/solutionDetailsViewModel.ts`
- [X] T031 [US2] Implement unavailable-state rendering with no numeric count in `frontend/src/components/solution-details/SolutionDetailsPanel.tsx`
- [X] T032 [P] [US2] Add component test for unavailable-state no-count rendering in `frontend/src/components/solution-details/SolutionDetailsPanel.test.tsx`
- [X] T033 [P] [US2] Implement Storybook stories for unavailable states in `frontend/src/components/solution-details/SolutionDetailsPanel.stories.tsx`

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 - Repeated Views Preserve Results (Priority: P3)

**Goal**: Guarantee repeated-request internal consistency for both available and unavailable outcomes under identical unchanged conditions.

**Independent Test**: Send rapid repeated requests for unchanged conditions and verify stable available count or stable unavailable reason semantics without degradation.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T034 [P] [US3] Add contract test for repeated available requests returning identical step count in `tests/contract/uc31_repeated_available_consistency.contract.test.js`
- [X] T035 [P] [US3] Add contract test for repeated unavailable requests returning same unavailable reason semantics in `tests/contract/uc31_repeated_unavailable_consistency.contract.test.js`
- [X] T036 [P] [US3] Add integration test for rapid repeated requests under unchanged conditions in `tests/integration/uc31_repeated_requests_consistency.integration.test.js`

### Implementation for User Story 3

- [X] T037 [US3] Implement unchanged-condition signature enforcement for repeated reads in `backend/src/services/practice/readConditionSignature.js`
- [X] T038 [US3] Implement repeated-request consistency policy for available/unavailable outcomes in `backend/src/services/practice/solutionDetailsService.js`
- [X] T039 [US3] Add non-degradation guard preventing conflicting unavailable semantics in `backend/src/services/practice/solutionDetailsService.js`
- [X] T040 [US3] Add frontend state handling to preserve stable reason display across rapid repeated unavailable responses in `frontend/src/components/solution-details/SolutionDetailsPanel.tsx`

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final cross-story quality, documentation, and verification.

- [X] T041 [P] Add SC-003 usability-validation protocol and evidence template in `validations/uc31-usability.md`
- [X] T042 [P] Execute SC-003 usability-validation runbook and record outcome evidence in `validations/uc31-usability.md`
- [X] T043 [P] Update quickstart validation steps evidence for FR-014 and FR-015 in `specs/031-view-solution-steps/quickstart.md`
- [X] T044 [P] Verify contract traceability coverage includes FR-001..FR-015 in `specs/031-view-solution-steps/contracts/solution-step-details-api.md`
- [X] T045 Run UC-31 targeted test command `npm test -- tests/contract/uc31_* tests/integration/uc31_*` and record pass/fail counts, failures, and timestamp in `validations/plans.md`
- [X] T046 [P] Update feature changelog entry for UC-31 in `./README.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T047 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [X] T048 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2; MVP.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US3 after foundation, but usually after US1 for incremental delivery.
- **Phase 5 (US3)**: Depends on Phase 2 and reuses US1/US2 endpoint semantics.
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after foundation.
- **US2 (P2)**: No hard dependency on US1 logic; same endpoint path with unavailable branches.
- **US3 (P3)**: Depends on core endpoint and unavailable classifications from US1/US2.

### Parallel Opportunities

- Setup parallel tasks: T002, T003, T004, T005.
- Foundational parallel tasks: T007, T008, T010, T011 (after T006/T009 scaffolding where needed).
- US1 parallel tests: T012, T013, T014, T021.
- US2 parallel tests: T023, T024, T025, T026, T032.
- US3 parallel tests: T034, T035, T036.
- Cross-cutting parallel tasks: T041, T043, T044, T046.

---

## Parallel Example: User Story 1

```bash
Task: "T012 [US1] Add contract test for available response payload in tests/contract/uc31_solution_details_available.contract.test.js"
Task: "T013 [US1] Add integration test for valid completion flow in tests/integration/uc31_view_steps_valid.integration.test.js"
Task: "T014 [US1] Add integration test for retry window behavior in tests/integration/uc31_retry_window.integration.test.js"
Task: "T021 [US1] Add component test for available labeled rendering in frontend/src/components/solution-details/SolutionDetailsPanel.test.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "T023 [US2] Add contract test for unavailable invalid/incomplete/missing responses in tests/contract/uc31_solution_details_unavailable.contract.test.js"
Task: "T024 [US2] Add contract test for timeout unavailable response in tests/contract/uc31_solution_details_timeout.contract.test.js"
Task: "T025 [US2] Add integration test for unavailable user messaging in tests/integration/uc31_unavailable_invalid_incomplete.integration.test.js"
Task: "T026 [US2] Add integration test for cross-session access rejection in tests/integration/uc31_solution_details_authz.integration.test.js"
```

## Parallel Example: User Story 3

```bash
Task: "T034 [US3] Add contract test for repeated available consistency in tests/contract/uc31_repeated_available_consistency.contract.test.js"
Task: "T035 [US3] Add contract test for repeated unavailable consistency in tests/contract/uc31_repeated_unavailable_consistency.contract.test.js"
Task: "T036 [US3] Add integration test for rapid repeated-request consistency in tests/integration/uc31_repeated_requests_consistency.integration.test.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate US1 independently with T012-T014.
4. Demo/deploy MVP behavior.

### Incremental Delivery

1. Add US1 (valid completed step details).
2. Add US2 (unavailable-state handling).
3. Add US3 (repeated-request consistency and non-degradation).
4. Finish Polish phase.

### Parallel Team Strategy

1. Team finishes Setup + Foundational together.
2. Then assign:
   - Developer A: US1 implementation/tests
   - Developer B: US2 implementation/tests
   - Developer C: US3 consistency implementation/tests
3. Merge with contract/schema alignment checks in Phase 6.

---

## Notes

- All tasks follow strict checklist format and include file paths.
- [P] tasks are safe to run in parallel when stated dependencies are met.
- User story labels appear only on user-story phase tasks.
- Contract and integration tests are included per constitutional quality gate requirements.
