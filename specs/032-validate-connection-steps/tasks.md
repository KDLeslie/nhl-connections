# Tasks: Validate Each Step of Connection

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/032-validate-connection-steps/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/step-validation-api.md`, `quickstart.md`

**Tests**: Tests are required (CR-005). Each user story includes integration tests and contract tests for changed API behavior.

**Organization**: Tasks are grouped by user story so each story can be implemented and validated independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize backend/frontend module layout and baseline test scaffolding.

- [ ] T001 Create backend UC-32 module folders in `backend/src/api/routes`, `backend/src/api/controllers`, `backend/src/services`, `backend/src/models`, `backend/src/api/response`, `backend/src/middleware`, `backend/tests/contract`, and `backend/tests/integration`
- [ ] T002 [P] Create frontend per-component folders in `frontend/src/components/practice/active-rule-profile-banner`, `frontend/src/components/practice/step-submission-form`, and `frontend/src/components/practice/step-submission-feedback`
- [ ] T003 [P] Create frontend API service scaffold in `frontend/src/services/soloChallengeApi.ts`
- [ ] T004 [P] Create UC-32 data fixtures in `backend/tests/fixtures/uc32-player-fixtures.json` and `backend/tests/fixtures/uc32-challenge-fixtures.json`
- [ ] T005 [P] Create Storybook story scaffolds for UC-32 components in `frontend/src/components/practice/active-rule-profile-banner/ActiveRuleProfileBanner.stories.tsx`, `frontend/src/components/practice/step-submission-form/StepSubmissionForm.stories.tsx`, and `frontend/src/components/practice/step-submission-feedback/StepSubmissionFeedback.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared policies and infrastructure required before user stories.

**⚠️ CRITICAL**: No user-story implementation starts before this phase completes.

- [ ] T006 Define canonical submission outcomes/constants in `backend/src/services/stepValidationOutcomeTypes.js`
- [ ] T007 [P] Implement active challenge rule-profile policy helper and precedence rules in `backend/src/services/ruleProfilePolicy.js`
- [ ] T008 Implement challenge-owner authorization middleware for `guest_user`/`registered_user` with explicit `admin` no-privileged-submission path in `backend/src/middleware/requireChallengeOwner.js`
- [ ] T009 [P] Implement authoritative teammate-data provider interface in `backend/src/services/teammateDataProvider.js`
- [ ] T010 Implement response payload mapping helpers in `backend/src/api/response/stepValidationResponses.js`
- [ ] T011 [P] Add traceability matrix (`FR/CR/SC -> tasks -> tests -> UC/SC/AT`) in `specs/032-validate-connection-steps/traceability.md`
- [ ] T012 Add explicit CR-002 data-boundary verification checklist in `specs/032-validate-connection-steps/boundary-verification.md`
- [ ] T013 [P] Add CI workflow for UC-32 contract/integration suite in `.github/workflows/uc32-validation.yml`

**Checkpoint**: Foundation complete; user-story phases can begin.

---

## Phase 3: User Story 1 - Validate Correct Step (Priority: P1) 🎯 MVP

**Goal**: Accept recognized valid teammate submissions and advance chain state correctly.

**Independent Test**: Start an active challenge, submit known valid steps (including consecutive chain), and verify accepted outcomes advance `currentPlayer` and chain order.

### Tests for User Story 1

- [X] T014 [P] [US1] Add contract test for active challenge state payload and `activeRuleProfile` visibility, including CR-003 checks for non-owner/admin access denial and no unrelated account/profile fields in `backend/tests/contract/uc32-get-active-challenge-state.contract.test.js`
- [X] T015 [P] [US1] Add contract test for accepted submission response semantics in `backend/tests/contract/uc32-submit-accepted.contract.test.js`
- [X] T016 [P] [US1] Add integration test for valid and consecutive progression in `backend/tests/integration/uc32-valid-consecutive-steps.integration.test.js`

### Implementation for User Story 1

- [ ] T017 [P] [US1] Implement `SoloChallengeSession` model in `backend/src/models/SoloChallengeSession.js`
- [ ] T018 [P] [US1] Implement `ValidationRuleProfile` model in `backend/src/models/ValidationRuleProfile.js`
- [ ] T019 [US1] Implement recognized-valid submit acceptance and chain advancement in `backend/src/services/stepValidationService.js`
- [ ] T020 [US1] Implement challenge-state and submit endpoints in `backend/src/api/routes/soloChallengeRoutes.js` and `backend/src/api/controllers/soloChallengeController.js`
- [ ] T021 [P] [US1] Implement active rule profile banner component in `frontend/src/components/practice/active-rule-profile-banner/ActiveRuleProfileBanner.tsx`
- [ ] T022 [P] [US1] Add unit/component test for rule profile banner in `frontend/src/components/practice/active-rule-profile-banner/ActiveRuleProfileBanner.test.tsx`
- [ ] T023 [US1] Implement recognized-player gating + accepted progression UI in `frontend/src/components/practice/step-submission-form/StepSubmissionForm.tsx`
- [ ] T024 [US1] Wire frontend challenge-state and submit API requests in `frontend/src/services/soloChallengeApi.ts`

**Checkpoint**: User Story 1 is independently functional and testable.

---

## Phase 4: User Story 2 - Reject Incorrect Step Without Progress Loss (Priority: P1)

**Goal**: Reject invalid/unrecognized/unavailable submissions with objective feedback and unchanged progress.

**Independent Test**: Submit invalid, unrecognized, and dependency-unavailable steps; verify required rejection feedback fields and unchanged chain/current-player state.

### Tests for User Story 2

- [X] T025 [P] [US2] Add contract test for invalid-connection rejection response in `backend/tests/contract/uc32-submit-rejected-invalid.contract.test.js`
- [X] T026 [P] [US2] Add contract test for unrecognized-player rejection response in `backend/tests/contract/uc32-submit-rejected-unrecognized.contract.test.js`
- [X] T027 [P] [US2] Add contract test for FR-015a retry-window boundary-precedence semantics in `backend/tests/contract/uc32-submit-temporary-unavailable-boundary.contract.test.js`
- [X] T028 [P] [US2] Add integration test for invalid-then-valid unchanged-state progression plus CR-003 verification that unauthorized/non-owner/admin submissions are denied without challenge-state mutation in `backend/tests/integration/uc32-invalid-then-valid.integration.test.js`

### Implementation for User Story 2

- [ ] T029 [P] [US2] Implement `StepSubmissionAttempt` model with canonical outcome constraints in `backend/src/models/StepSubmissionAttempt.js`
- [ ] T030 [P] [US2] Implement `TeammateValidationRecord` model with `retryWindowMs` and `retryWindowClosedAt` constraints in `backend/src/models/TeammateValidationRecord.js`
- [ ] T031 [US2] Implement invalid and unrecognized rejection branches with unchanged-state guarantees in `backend/src/services/stepValidationService.js`
- [ ] T032 [US2] Implement FR-015/FR-015a retry-window and late-result non-override logic in `backend/src/services/teammateValidationService.js`
- [ ] T033 [US2] Update rejection/temporary-unavailable payload mapping with reason category, next-step guidance, and unchanged-state confirmation in `backend/src/api/response/stepValidationResponses.js`
- [ ] T034 [US2] Implement rejection and temporary-unavailable feedback component in `frontend/src/components/practice/step-submission-feedback/StepSubmissionFeedback.tsx`
- [ ] T035 [P] [US2] Add component test for feedback content criteria in `frontend/src/components/practice/step-submission-feedback/StepSubmissionFeedback.test.tsx`
- [ ] T036 [US2] Enforce unchanged chain/current-player rendering after non-accepted outcomes in `frontend/src/components/practice/step-submission-form/StepSubmissionForm.tsx`
- [ ] T037 [P] [US2] Add component test for unchanged-state rendering in `frontend/src/components/practice/step-submission-form/StepSubmissionForm.test.tsx`

**Checkpoint**: User Story 2 is independently functional and testable.

---

## Phase 5: User Story 3 - Cancel Submission Cleanly (Priority: P2)

**Goal**: Cancel an in-progress submission before final submit without validation execution or state mutation.

**Independent Test**: Start a draft submission, cancel before final submit, and verify `canceled` outcome with no validation side-effects.

### Tests for User Story 3

- [ ] T038 [P] [US3] Add contract test for cancel endpoint semantics, including CR-003 authorization denial for non-owner/admin callers and no profile-data exposure in `backend/tests/contract/uc32-cancel-submission.contract.test.js`
- [ ] T039 [P] [US3] Add integration test for cancel-before-submit unchanged-state behavior in `backend/tests/integration/uc32-cancel-before-submit.integration.test.js`

### Implementation for User Story 3

- [ ] T040 [P] [US3] Implement `StepDraftSubmission` model and cancel lifecycle constraints in `backend/src/models/StepDraftSubmission.js`
- [ ] T041 [US3] Implement cancel command handling (no validation execution) in `backend/src/services/stepValidationService.js`
- [ ] T042 [US3] Implement cancel endpoint/controller handling in `backend/src/api/routes/soloChallengeRoutes.js` and `backend/src/api/controllers/soloChallengeController.js`
- [ ] T043 [US3] Implement cancel interaction UX in `frontend/src/components/practice/step-submission-form/StepSubmissionForm.tsx`

**Checkpoint**: User Story 3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate scenario thresholds, documentation obligations, and execution evidence.

- [ ] T044 [P] Update player-facing gameplay guidance in `docs/gameplay/uc32-step-validation.md`
- [ ] T045 [P] Validate SC-001 and SC-004 sample thresholds and record results in `validations/tasks.md`
- [ ] T046 [P] Validate SC-002 and SC-003 sample thresholds and record results in `validations/tasks.md`
- [ ] T047 [P] Validate SC-006 authoritative dataset agreement threshold and record results in `validations/tasks.md`
- [ ] T048 [P] Validate SC-007 latency threshold (>=300 finalized submissions, p95 <=1s) and record results in `validations/tasks.md`
- [ ] T049 [P] Validate SC-008 and SC-009 outage thresholds (>=100 short-outage + >=100 long-outage cases) and record results in `validations/tasks.md`
- [ ] T050 [P] Validate SC-010 rule-profile visibility threshold (>=100 challenges) and record results in `validations/tasks.md`
- [ ] T051 [P] Validate SC-005 usability threshold (>=20 participants, >=90% correct feedback identification) and record results in `validations/tasks.md`
- [ ] T052 [P] Run quickstart validation flow and update execution notes in `specs/032-validate-connection-steps/quickstart.md`
- [X] T053 [P] Update plan-validation evidence for UC-32 in `validations/plans.md`
- [X] T054 Execute `npm test -- backend/tests/contract/uc32-*.test.js backend/tests/integration/uc32-*.test.js` and record command output + pass/fail summary in `validations/tasks.md`
- [ ] T055 Validate constitution evidence checklist (Architecture/Security/Real-Time/Quality/Traceability/Documentation gates) and record findings in `validations/tasks.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T056 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2.
- **Phase 4 (US2)**: Depends on US1 submission flow + Phase 2.
- **Phase 5 (US3)**: Depends on Phase 2 and shared submission service.
- **Phase 6 (Polish)**: Depends on completion of target user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after foundational work.
- **US2 (P1)**: Depends on core submission pipeline built in US1.
- **US3 (P2)**: Depends on foundational + shared submission service; independent of US2 rejection logic.

### Dependency Graph

- Foundation: `Phase 1 -> Phase 2`
- Story order: `US1 -> (US2, US3)`
- Polish: `US1 + US2 + US3 -> Phase 6`

---

## Parallel Execution Examples

### User Story 1

```bash
# Parallel test work
T014, T015, T016

# Parallel model/component work
T017, T018, T021, T022
```

### User Story 2

```bash
# Parallel test work
T025, T026, T027, T028

# Parallel model/component work
T029, T030, T035, T037
```

### User Story 3

```bash
# Parallel test work
T038, T039

# Parallel model/component work
T040, T043
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 and Phase 2.
2. Deliver Phase 3 (US1 only).
3. Validate US1 independently via T014-T016.

### Incremental Delivery

1. Add US1 (valid progression).
2. Add US2 (rejection + retry-boundary behavior).
3. Add US3 (cancel flow).
4. Execute Phase 6 scenario-metric validation and documentation evidence.

### Format Validation

All tasks follow required checklist format:
- Checkbox prefix: `- [ ]`
- Sequential IDs: `T001` to `T055`
- `[P]` marker only on parallelizable tasks
- `[US#]` labels only on user-story tasks
- Exact file paths included in every task
