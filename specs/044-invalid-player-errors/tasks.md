# Tasks: Clear Invalid Submission Errors (UC-44)

**Input**: Design documents from `/specs/044-invalid-player-errors/`  
**Prerequisites**: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/plan.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/spec.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/research.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/data-model.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/contracts/invalid-player-errors-api.md`

**Tests**: Integration tests are required per user story and contract tests are required for contract changes (CR-005).

**Organization**: Tasks are grouped by user story so each story can be implemented and validated independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish UC-44 module scaffolding and shared constants.

- [X] T001 Create feature directories in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44 and /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44
- [X] T002 Define shared policy constants in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/policies.js
- [X] T003 [P] Add frontend constants for message-group lifecycle and retry states in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/constants.ts
- [X] T004 [P] Add contract test fixtures for rejection, unavailable, and signal payloads in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/fixtures/uc44-submission-feedback.json

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared policies/utilities required by all stories.

**⚠️ CRITICAL**: Complete before any user story implementation.

- [X] T005 Implement input normalization policy utility in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/normalization.js
- [X] T006 Implement guidance-selection policy mapping in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/guidance-policy.js
- [X] T007 Implement retry-boundary evaluator (`<=30000` vs `>30000`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/retry-boundary.js
- [X] T008 [P] Implement operational-signal recorder service in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/operationalSignalsService.js
- [X] T009 [P] Implement message-group lifecycle helper (replace + timer restart) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/message-group-lifecycle.js
- [X] T010 Implement UC-44 validation orchestration service in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/playerSubmissionValidationService.js
- [X] T011 Implement UC-44 submission/retry/signal request validators in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/schemas/uc44-submission-schemas.js
- [X] T012 Implement submission-signal access guard (participant own submission or admin) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/middleware/uc44SignalAccessGuard.js
- [X] T050 Implement authenticated-session and RBAC middleware for UC-44 submission/retry/cancel endpoints in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/middleware/uc44SubmissionAuthGuard.js

**Checkpoint**: Foundation is complete and story work can begin.

---

## Phase 3: User Story 1 - Show Immediate Invalid Submission Feedback (Priority: P1) 🎯 MVP

**Goal**: Provide immediate, clear invalid feedback and support corrected resubmission.

**Independent Test**: Submit an invalid player, confirm immediate message, then submit a valid correction and confirm gameplay continues.

### Tests for User Story 1 (REQUIRED)

- [X] T013 [P] [US1] Add contract test for rejected invalid response structure in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/submission-rejected.contract.test.js
- [X] T014 [P] [US1] Add integration test for unknown-player immediate feedback and corrected resubmit flow in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/unknown-player-feedback.integration.test.js
- [X] T045 [P] [US1] Add explicit SC-001 latency-threshold integration assertions (`<=2s` invalid feedback) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/invalid-feedback-latency.integration.test.js
- [X] T015 [P] [US1] Add component test for SubmissionErrorGroup in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.test.tsx
- [ ] T052 [P] [US1] Add integration test for FR-016 idle auto-dismiss behavior (`3s` timeout with no user action) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/error-auto-dismiss.integration.test.js

### Implementation for User Story 1

- [ ] T016 [US1] Implement submission invalid-rejection handler in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissionsController.js
- [X] T017 [US1] Implement SubmissionErrorGroup component in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.tsx
- [ ] T018 [US1] Implement SubmissionErrorGroup Storybook story in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.stories.tsx
- [X] T019 [US1] Implement submission feedback state handling in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/state/submissionFeedbackSlice.ts
- [X] T020 [US1] Integrate corrected resubmission API flow in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/services/submissionApi.ts

**Checkpoint**: US1 is independently functional and testable.

---

## Phase 4: User Story 2 - Explain Specific Validation Failure Types (Priority: P2)

**Goal**: Return specific reason-category feedback, including multi-reason responses.

**Independent Test**: Trigger invalid connection, duplicate, blocked, and unknown cases and confirm reason-specific responses.

### Tests for User Story 2 (REQUIRED)

- [X] T021 [P] [US2] Add contract test for reason-category coverage including blocked-opponent requirement in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/reason-categories.contract.test.js
- [X] T022 [P] [US2] Add integration test for multi-reason separate-message response behavior in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/multi-reason-rejection.integration.test.js
- [X] T053 [P] [US2] Add contract test for ELQ-001 message-quality rubric compliance (what-failed + next-step + banned-jargon checks) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/error-language-quality.contract.test.js

### Implementation for User Story 2

- [X] T023 [US2] Implement backend reason aggregation in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/reason-aggregation.js
- [X] T024 [US2] Implement blocked-player message formatter with opponent display name in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/powerup-blocked-message.js
- [ ] T025 [US2] Integrate reason-to-guidance-class mapping in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/playerSubmissionValidationService.js
- [X] T026 [US2] Update SubmissionErrorGroup rendering for deterministic multi-message display in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.tsx
- [ ] T027 [US2] Add Storybook multi-reason scenario for SubmissionErrorGroup in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.stories.tsx
- [ ] T054 [US2] Implement ELQ-001 message-quality validator and enforce it in rejection payload composition in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/uc44/error-language-quality.js and /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/playerSubmissionValidationService.js

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 - Preserve Match Integrity During Error States (Priority: P3)

**Goal**: Keep state/timer authoritative during rejection flows, enforce retry-boundary semantics, preserve deterministic disconnect/reconnect behavior, and expose operational signals with correct authorization.

**Independent Test**: Reject/cancel/unavailable flows maintain unchanged authoritative state and running timer; signals are queryable with role-appropriate access.

### Tests for User Story 3 (REQUIRED)

- [X] T028 [P] [US3] Add contract test for retry-boundary response semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/retry-boundary.contract.test.js
- [X] T029 [P] [US3] Add contract test for operational-signal response schema in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/operational-signals.contract.test.js
- [X] T030 [P] [US3] Add contract test for operational-signal access control in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/operational-signals-access.contract.test.js
- [X] T057 [P] [US3] Add contract test for submission/retry/cancel auth and RBAC enforcement (`registered_user`/`guest_user` allowed, unauthenticated denied) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/submission-authz.contract.test.js
- [ ] T031 [P] [US3] Add integration test for message-group replacement and timer restart in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/message-group-replacement.integration.test.js
- [X] T032 [P] [US3] Add integration test for cancellation-during-validation state integrity in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/cancel-and-state-integrity.integration.test.js
- [X] T046 [P] [US3] Add integration test for disconnect/reconnect during invalid-flow state (authoritative timer/retry/context resync) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/disconnect-reconnect-invalid-flow.integration.test.js
- [X] T055 [P] [US3] Add contract test for reconnect invalid-flow resync payload and ordering guarantees (state/context delivered before further submission acceptance) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc44/reconnect-resync.contract.test.js
- [ ] T056 [P] [US3] Add integration test that reconnecting clients cannot submit until invalid-flow context hydration is complete in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/reconnect-submission-gating.integration.test.js
- [ ] T059 [P] [US3] Add reconnect recovery timing integration benchmark for NFR-002 with explicit p95 assertion (`>=20` controlled reconnect trials, `p95 <= 5s`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc44/reconnect-recovery-timing.integration.test.js
- [X] T033 [P] [US3] Add component test for ValidationRetryStatus in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/ValidationRetryStatus/ValidationRetryStatus.test.tsx

### Implementation for User Story 3

- [X] T034 [US3] Implement unavailable-validation and retry-status controller behavior in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissionRetryController.js
- [X] T035 [US3] Implement cancellation endpoint behavior in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissionCancelController.js
- [X] T036 [US3] Implement operational-signal query endpoint with access guard in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/operationalSignalsController.js
- [ ] T037 [US3] Integrate realtime submission rejection payload lifecycle fields in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/submissionFeedbackPublisher.js
- [X] T038 [US3] Implement ValidationRetryStatus component in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/ValidationRetryStatus/ValidationRetryStatus.tsx
- [ ] T039 [US3] Implement ValidationRetryStatus Storybook story in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/components/ValidationRetryStatus/ValidationRetryStatus.stories.tsx
- [X] T040 [US3] Implement frontend retry-state and message-group replacement logic in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/state/submissionFeedbackSlice.ts
- [ ] T047 [US3] Implement backend reconnect resync publisher for active invalid-flow context in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/uc44InvalidFlowResyncPublisher.js
- [ ] T048 [US3] Integrate frontend reconnect hydration for restored invalid-flow context in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/features/uc44/state/submissionFeedbackSlice.ts
- [ ] T058 [US3] Apply uc44SubmissionAuthGuard to submission/retry/cancel handlers in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissionsController.js, /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissionRetryController.js, and /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/submissionCancelController.js

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Close constitution, traceability, documentation, and non-functional validation gaps.

- [ ] T041 [P] Add source-file purpose headers and non-trivial function docs across all new UC-44 backend and frontend source files (including `backend/src/validation/uc44/*.js`, `backend/src/services/playerSubmissionValidationService.js`, `backend/src/realtime/*.js`, `frontend/src/features/uc44/**/*.ts`, and `frontend/src/features/uc44/**/*.tsx`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09
- [ ] T042 [P] Add explicit CR-002 data-boundary verification notes to plan/spec traceability in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/spec.md
- [ ] T043 Add SC-004 usability/readability evidence task execution notes (sample size + method + result) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/044-invalid-player-errors/quickstart.md
- [ ] T044 Add constitutional compliance evidence summary for PR readiness in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/analyze.md
- [ ] T049 Add user-facing gameplay help update for invalid-submission message lifecycle and retry guidance (CR-007) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/README.md

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T060 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [ ] T061 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2; MVP.
- **Phase 4 (US2)**: Depends on Phase 2; can proceed after US1 starts.
- **Phase 5 (US3)**: Depends on Phase 2; can proceed after US1 starts.
- **Phase 6 (Polish)**: Depends on completion of desired user stories.

### User Story Completion Order

1. **US1 (P1)**: Immediate invalid feedback and corrected resubmission.
2. **US2 (P2)**: Specific and multi-reason error semantics.
3. **US3 (P3)**: Integrity, retry-boundary precision, observability, and access control.

### Within Each User Story

- Write/confirm contract and integration tests first.
- Implement backend policy/services/controllers next.
- Implement frontend state/components after backend behavior is stable.
- Validate independent-test criteria before moving on.

---

## Parallel Execution Examples

### User Story 1

```bash
Task: "T013 [US1] tests/contract/uc44/submission-rejected.contract.test.js"
Task: "T014 [US1] tests/integration/uc44/unknown-player-feedback.integration.test.js"
Task: "T045 [US1] tests/integration/uc44/invalid-feedback-latency.integration.test.js"
Task: "T052 [US1] tests/integration/uc44/error-auto-dismiss.integration.test.js"
Task: "T015 [US1] frontend/src/features/uc44/components/SubmissionErrorGroup/SubmissionErrorGroup.test.tsx"
```

### User Story 2

```bash
Task: "T021 [US2] tests/contract/uc44/reason-categories.contract.test.js"
Task: "T022 [US2] tests/integration/uc44/multi-reason-rejection.integration.test.js"
Task: "T053 [US2] tests/contract/uc44/error-language-quality.contract.test.js"
```

### User Story 3

```bash
Task: "T028 [US3] tests/contract/uc44/retry-boundary.contract.test.js"
Task: "T029 [US3] tests/contract/uc44/operational-signals.contract.test.js"
Task: "T030 [US3] tests/contract/uc44/operational-signals-access.contract.test.js"
Task: "T057 [US3] tests/contract/uc44/submission-authz.contract.test.js"
Task: "T055 [US3] tests/contract/uc44/reconnect-resync.contract.test.js"
Task: "T031 [US3] tests/integration/uc44/message-group-replacement.integration.test.js"
Task: "T032 [US3] tests/integration/uc44/cancel-and-state-integrity.integration.test.js"
Task: "T046 [US3] tests/integration/uc44/disconnect-reconnect-invalid-flow.integration.test.js"
Task: "T056 [US3] tests/integration/uc44/reconnect-submission-gating.integration.test.js"
Task: "T059 [US3] tests/integration/uc44/reconnect-recovery-timing.integration.test.js"
Task: "T033 [US3] frontend/src/features/uc44/components/ValidationRetryStatus/ValidationRetryStatus.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete US1 tasks (T013-T020, T045, T052) and required security controls (T057, T058) before release.
3. Validate US1 independently.

### Incremental Delivery

1. Deliver US1 as MVP.
2. Add US2 for richer reason-specific messaging.
3. Add US3 for integrity/retry/observability/access control.
4. Complete Phase 6 for constitution and quality closure.

## Notes

- Tasks marked **[P]** are parallelizable (different files, no dependency conflict).
- Story-labeled tasks map directly to user-story delivery units.
- All tasks include absolute file paths and executable actions.
