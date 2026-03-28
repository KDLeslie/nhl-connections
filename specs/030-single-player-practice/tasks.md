# Tasks: Connect Two Random NHL Players in Single-Player Practice

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for interface changes.

**Organization**: Tasks are grouped by user story to enable independent implementation and independent validation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no unmet dependency)
- **[Story]**: User story label (`[US1]`, `[US2]`, `[US3]`) for story-phase tasks only
- Every task includes an exact file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize UC-30 implementation scaffolding and test layout.

- [X] T001 Create backend practice feature directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/practice/`
- [X] T002 Create frontend practice feature directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/practice/`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/`, and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/practice/`
- [X] T003 [P] Create UC-30 contract/integration test directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc30/`
- [X] T004 [P] Create traceability matrix file `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/traceability.md` with sections for US/FR/UC/SC/AT mapping

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared runtime and policy primitives required by all user stories.

**⚠️ CRITICAL**: No user story implementation starts until this phase is complete.

- [X] T005 Define shared practice domain types and enums in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/types.ts`
- [X] T006 [P] Implement session-scoped practice repository primitives in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/repository/practiceRepository.ts`
- [X] T007 [P] Implement NHL validation gateway abstraction in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/nhlValidationGateway.ts`
- [X] T008 Implement challenge generation policy service (3 retries, 15-second timeout) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/challengeGenerationPolicy.ts`
- [X] T009 Implement FR-008a structured rejection payload builder in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/rejectionPayloadBuilder.ts`
- [X] T010 Implement practice API auth/access guard for guest-safe practice endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/middleware/requirePracticeAccess.ts`
- [X] T011 [P] Add shared contract payload schemas for UC-30 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/schemas/practiceSchemas.ts`
- [X] T012 Create integration test fixtures/mocks for start, submit, timeout, and dependency-unavailable paths in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc30/helpers/practiceFixtures.ts`

**Checkpoint**: Foundation is ready; user stories can be implemented and tested independently.

---

## Phase 3: User Story 1 - Start Solo Practice Challenge (Priority: P1) 🎯 MVP

**Goal**: Start a single-player practice attempt with a valid random Start/End pair and correct startup failure behavior.

**Independent Test**: Start flow returns an active attempt with required in-progress fields, or returns explicit retry/timeout outcomes with no broken active attempt.

### Tests for User Story 1 (REQUIRED) ⚠️

- [X] T013 [P] [US1] Add contract test for start success, generation failure, and timeout responses in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/start-practice.contract.test.ts`
- [X] T014 [P] [US1] Add contract test for current-state payload field completeness (FR-018) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/get-practice-state.contract.test.ts`
- [X] T015 [P] [US1] Add integration test for startup retry/timeout lifecycle in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc30/us1-start-practice.integration.test.ts`
- [X] T045 [P] [US1] Add contract/integration access-control tests for unauthorized practice endpoint access in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/practice-access-control.contract.test.ts` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc30/practice-access-control.integration.test.ts`

### Implementation for User Story 1

- [X] T016 [US1] Implement start-attempt orchestration service in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/startPracticeAttemptService.ts`
- [X] T017 [US1] Implement start endpoint handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/practice/startSinglePlayerPractice.ts`
- [X] T018 [US1] Implement current-state endpoint handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/practice/getSinglePlayerPracticeState.ts`
- [X] T019 [P] [US1] Implement frontend API client methods for start/get state in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/practice/singlePlayerPracticeClient.ts`
- [X] T020 [P] [US1] Implement practice startup/in-progress page rendering Start/End/current/chain/step fields in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/practice/SinglePlayerPracticeStartPage.tsx`
- [X] T021 [US1] Update only the Startup & In-Progress sections in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/traceability.md` for US1/FR-001..FR-003/FR-017/FR-018

**Checkpoint**: User Story 1 is independently functional and testable (MVP).

---

## Phase 4: User Story 2 - Build and Complete Connection Chain (Priority: P1)

**Goal**: Accept valid teammate submissions, update chain/steps, and complete with final metrics.

**Independent Test**: Valid submission sequence advances chain and completes attempt; completion payload includes step count and shortest-path length only after completion.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T022 [P] [US2] Add contract test for accepted submission and completion responses in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/submit-connection-accept-complete.contract.test.ts`
- [X] T023 [P] [US2] Add integration test for chain progression and completion metrics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc30/us2-chain-completion.integration.test.ts`

### Implementation for User Story 2

- [X] T024 [US2] Implement submission command service for valid teammate acceptance in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/submitConnectionService.ts`
- [X] T025 [P] [US2] Implement chain progression and step counter logic in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/chainProgressService.ts`
- [X] T026 [P] [US2] Implement completion finalization service (FR-010/FR-015) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/completionResultService.ts`
- [X] T027 [US2] Implement submit endpoint handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/practice/submitSinglePlayerConnection.ts`
- [X] T028 [P] [US2] Implement frontend chain/progress component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/ConnectionChainPanel/ConnectionChainPanel.tsx`
- [X] T029 [P] [US2] Implement frontend completion metrics component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx`
- [X] T030 [US2] Integrate accepted/completed submission state flow in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/practice/SinglePlayerPracticePage.tsx`
- [X] T031 [US2] Update only the Submission Progression & Completion sections in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/traceability.md` for US2/FR-004..FR-011/FR-015

**Checkpoint**: User Story 2 is independently functional and testable.

---

## Phase 5: User Story 3 - Handle Invalid Inputs and Exit Safely (Priority: P2)

**Goal**: Reject invalid/unrecognized/repeated/dependency-unavailable submissions with structured guidance and handle exit semantics safely.

**Independent Test**: Rejections always return FR-008a structured fields and unchanged state; exits correctly produce abandoned vs preserved completed states.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T032 [P] [US3] Add contract test for structured rejection payload fields including dependency-unavailable path in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/submit-connection-rejections.contract.test.ts`
- [X] T033 [P] [US3] Add contract test for exit behavior on active vs completed attempts in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/uc30/exit-practice.contract.test.ts`
- [X] T034 [P] [US3] Add integration test for invalid inputs, unchanged-state guarantees, and exit safety in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/uc30/us3-invalid-and-exit.integration.test.ts`

### Implementation for User Story 3

- [X] T035 [US3] Implement rejection evaluation service for invalid/non-teammate/repeated/dependency-unavailable outcomes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/rejectionEvaluationService.ts`
- [X] T036 [US3] Implement exit-attempt service preserving completed status (FR-019) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/exitPracticeAttemptService.ts`
- [X] T037 [US3] Implement exit endpoint handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/practice/exitSinglePlayerPractice.ts`
- [X] T038 [P] [US3] Implement frontend structured rejection message banner in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/SubmissionErrorBanner/SubmissionErrorBanner.tsx`
- [X] T039 [US3] Integrate rejection and exit flows in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/practice/SinglePlayerPracticePage.tsx`
- [X] T040 [US3] Update only the Rejections, Exit, and Dependency-Failure sections in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/traceability.md` for US3/FR-008/FR-008a/FR-012/FR-016/FR-019/FR-020

**Checkpoint**: User Story 3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final consistency, documentation, and cross-story validation.

- [X] T041 [P] Update quickstart execution notes with final validation commands in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/quickstart.md`
- [X] T042 Execute `npm run test -- tests/contract/uc30` and `npm run test -- tests/integration/uc30` from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09` and record command output in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/implementation-notes.md` with pass criteria "both commands exit 0"
- [X] T043 [P] Reconcile contract/spec/data-model congruence notes for FR-008a and FR-018..FR-020 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md`
- [X] T044 Finalize checklist and traceability status in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/checklists/review.md` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/traceability.md`
- [X] T046 [P] Create `ConnectionChainPanel` component test in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/ConnectionChainPanel/ConnectionChainPanel.test.tsx` and Storybook story in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/ConnectionChainPanel/ConnectionChainPanel.stories.tsx`
- [X] T047 [P] Create `CompletionResultPanel` component test in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx` and Storybook story in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.stories.tsx`
- [X] T048 [P] Create `SubmissionErrorBanner` component test in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/SubmissionErrorBanner/SubmissionErrorBanner.test.tsx` and Storybook story in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/practice/SubmissionErrorBanner/SubmissionErrorBanner.stories.tsx`
- [X] T049 Add CI workflow step to run UC-30 contract/integration suites on every push and every pull request merge in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/.github/workflows/ci.yml`
- [X] T050 Produce SC-001 startup reliability evidence (30-day/500 starts) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/evidence/sc-001-start-reliability.md` from aggregated start-attempt logs
- [X] T051 Produce SC-005 moderated first-time-player usability run evidence in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/evidence/sc-005-usability.md`
- [X] T052 Implement submission-outcome latency instrumentation in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/practice/services/submissionOutcomeTimingService.ts`
- [X] T053 Produce SC-007 latency-threshold evidence (>=95% within 2 seconds across >=300 outcomes) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/evidence/sc-007-latency.md`
- [X] T054 Update user-facing gameplay guidance for start flow, submission rules, rejection-message interpretation, and completion metrics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/030-single-player-practice/user-guidance.md`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T055 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user-story implementation.
- **Phase 3 (US1)**: Depends on Phase 2 completion.
- **Phase 4 (US2)**: Depends on Phase 2 completion (can run in parallel with US1 if staffed).
- **Phase 5 (US3)**: Depends on Phase 2 completion (can run in parallel with US1/US2 if staffed).
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: Independent after foundational phase.
- **US2 (P1)**: Independent after foundational phase; uses active-attempt fixtures and does not require US1 completion.
- **US3 (P2)**: Independent after foundational phase; validates rejection/exit paths and integrates with shared submission state.

### Within Each User Story

- Tests first and initially failing.
- Service-layer logic before endpoint wiring.
- Backend interface behavior before frontend consumption.
- Traceability updates before story sign-off.

### Parallel Opportunities

- Setup: T003, T004 parallel.
- Foundational: T006, T007, T011 parallel after T005.
- US1: T013, T014, T015 parallel; T019 and T020 parallel after backend contract stabilizes.
- US2: T022 and T023 parallel; T025, T026, T028, T029 parallel where dependencies permit.
- US3: T032, T033, T034 parallel; T038 parallel with backend service work.
- Polish: T041 and T043 parallel.

---

## Parallel Example: User Story 1

```bash
Task: "T013 [US1] Contract test for start endpoint in tests/contract/uc30/start-practice.contract.test.ts"
Task: "T014 [US1] Contract test for current state payload in tests/contract/uc30/get-practice-state.contract.test.ts"
Task: "T015 [US1] Integration test for startup retry/timeout in tests/integration/uc30/us1-start-practice.integration.test.ts"
```

## Parallel Example: User Story 2

```bash
Task: "T025 [US2] Chain progression service in backend/src/practice/services/chainProgressService.ts"
Task: "T026 [US2] Completion result service in backend/src/practice/services/completionResultService.ts"
Task: "T028 [US2] Connection chain panel in frontend/src/components/practice/ConnectionChainPanel/ConnectionChainPanel.tsx"
Task: "T029 [US2] Completion result panel in frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "T032 [US3] Contract test for structured rejections in tests/contract/uc30/submit-connection-rejections.contract.test.ts"
Task: "T033 [US3] Contract test for exit semantics in tests/contract/uc30/exit-practice.contract.test.ts"
Task: "T038 [US3] Submission error banner in frontend/src/components/practice/SubmissionErrorBanner/SubmissionErrorBanner.tsx"
```

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1) only.
3. Validate US1 independently using T013-T015.
4. Demo startup flow and retry/timeout behavior.

### Incremental Delivery

1. Foundation complete.
2. Deliver US1 (MVP).
3. Deliver US2 (core gameplay completion).
4. Deliver US3 (robust rejection/exit behavior).
5. Finish with polish and final congruence checks.

### Parallel Team Strategy

1. Team completes Setup + Foundational together.
2. After Phase 2:
   - Developer A: US1 backend + tests
   - Developer B: US2 backend/frontend + tests
   - Developer C: US3 backend/frontend + tests
3. Merge per-story increments once independent tests pass.

---

## Notes

- [P] tasks target separate files with no direct unmet dependency.
- Story labels (`[US1]`, `[US2]`, `[US3]`) maintain story-level traceability.
- Each story is independently testable against its own acceptance criteria.
- Include RBAC/session validation checks in endpoint tasks where required.
- Keep `UCs/`, `SCs/`, and `ATs/` traceability current as tasks complete.
