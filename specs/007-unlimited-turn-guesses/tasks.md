---

description: "Task list for Unlimited Guesses Within Turn Timer"
---

# Tasks: Unlimited Guesses Within Turn Timer

**Input**: Design documents from `/specs/007-unlimited-turn-guesses/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Confirm backend/frontend folders exist per plan in `backend/` and `frontend/`
- [X] T002 [P] Sync lint/test commands in `package.json` with `npm test && npm run lint`
- [X] T003 [P] Add baseline test utilities for integration/contract tests in `backend/tests/helpers/testSetup.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**?? CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 [P] Add turn-attempt model types in `backend/src/models/turnAttempt.ts`
- [X] T005 [P] Add rate-limit state model in `backend/src/models/rateLimitState.ts`
- [X] T006 [P] Add validation feedback model in `backend/src/models/validationFeedback.ts`
- [X] T007 [P] Add timer state model in `backend/src/models/timerState.ts`
- [X] T008 [P] Implement rate-limit utility with window/cooldown config in `backend/src/services/rateLimitService.ts`
- [X] T009 [P] Add server-time ordering helper for expiry decisions in `backend/src/services/turnTimerService.ts`
- [X] T010 [P] Add validation feedback formatter (full vs compact) in `backend/src/services/validationFeedbackService.ts`
- [X] T011 [P] Add auth guard middleware for turn submissions in `backend/src/api/middleware/requireSession.ts`
- [X] T012 [P] Define realtime event payload types in `backend/src/events/turnEvents.ts`
- [X] T013 [P] Define API client wrapper in `frontend/src/services/turnGuessApi.ts`
- [X] T014 [P] Define realtime event handler utilities in `frontend/src/services/turnEvents.ts`
- [X] T015 [P] Define traceability map references in `specs/007-unlimited-turn-guesses/traceability.md`
- [X] T016 [P] Verify data-ownership boundaries (SQLite/Neo4j unchanged; session runtime only) in `specs/007-unlimited-turn-guesses/data-boundary-checklist.md`
**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Unlimited Guesses During Turn (Priority: P1) ?? MVP

**Goal**: Allow multiple guesses per turn with validation feedback, rate limiting, and server-authoritative expiry behavior.

**Independent Test**: Submit multiple invalid guesses, trigger validating indicator, hit rate limit, and confirm valid guess ends the turn before expiry.

### Tests for User Story 1 (REQUIRED) ??

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T017 [P] [US1] Contract test for POST `/matches/{matchId}/turns/{turnId}/guesses` in `backend/tests/contract/turnGuesses.contract.test.ts`
- [X] T018 [P] [US1] Contract test for realtime events in `backend/tests/contract/turnEvents.contract.test.ts`
- [X] T019 [P] [US1] Integration test for multiple invalid guesses with timer continuity in `backend/tests/integration/turnGuesses.invalid.test.ts`
- [X] T020 [P] [US1] Integration test for valid guess ending turn in `backend/tests/integration/turnGuesses.valid.test.ts`
- [X] T021 [P] [US1] Integration test for validating indicator delay in `backend/tests/integration/turnGuesses.validating.test.ts`
- [X] T022 [P] [US1] Integration test for rate limiting cooldown behavior in `backend/tests/integration/turnGuesses.rateLimit.test.ts`
- [X] T023 [P] [US1] Integration test for near-expiry ordering in `backend/tests/integration/turnGuesses.expiry.test.ts`
- [X] T024 [P] [US1] Frontend component test for validation feedback rendering in `frontend/src/components/TurnValidationFeedback/TurnValidationFeedback.test.tsx`
- [X] T025 [P] [US1] Frontend component test for rate-limit messaging in `frontend/src/components/TurnRateLimitNotice/TurnRateLimitNotice.test.tsx`

### Implementation for User Story 1

- [X] T026 [P] [US1] Implement turn guess service (validate, accept/reject, expiry ordering) in `backend/src/services/turnGuessService.ts`
- [X] T027 [P] [US1] Implement rate-limit enforcement in `backend/src/services/rateLimitService.ts`
- [X] T028 [P] [US1] Implement realtime event publishing for validation/accept/reject in `backend/src/events/turnEventsPublisher.ts`
- [X] T029 [US1] Wire POST handler for guesses in `backend/src/api/turnGuesses.ts`
- [X] T030 [US1] Integrate timer-authoritative checks in `backend/src/services/turnTimerService.ts`
- [X] T031 [US1] Add validation feedback mapping (full vs compact) in `backend/src/services/validationFeedbackService.ts`
- [X] T032 [P] [US1] Add frontend validating indicator component in `frontend/src/components/TurnValidationFeedback/TurnValidationFeedback.tsx`
- [X] T033 [P] [US1] Add frontend rate-limit notice component in `frontend/src/components/TurnRateLimitNotice/TurnRateLimitNotice.tsx`
- [X] T034 [P] [US1] Update guess input flow to allow repeated submissions in `frontend/src/components/TurnGuessInput/TurnGuessInput.tsx`
- [X] T035 [US1] Integrate realtime events into turn UI state in `frontend/src/services/turnEvents.ts`
- [X] T036 [US1] Hook turn guess API into UI submission flow in `frontend/src/services/turnGuessApi.ts`
- [X] T037 [P] [US1] Add Storybook stories for validation feedback in `frontend/src/components/TurnValidationFeedback/TurnValidationFeedback.stories.tsx`
- [X] T038 [P] [US1] Add Storybook stories for rate-limit notice in `frontend/src/components/TurnRateLimitNotice/TurnRateLimitNotice.stories.tsx`
- [X] T039 [US1] Update user-facing messaging copy in `frontend/src/components/TurnValidationFeedback/messages.ts`
- [X] T040 [US1] Update API route registration in `backend/src/api/index.ts`
- [X] T041 [US1] Update realtime event wiring in `backend/src/events/index.ts`

**Checkpoint**: User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T042 [P] Add observability notes for rate limiting and validation delay in `docs/observability.md`
- [X] T043 [P] Add documentation note for user-facing timer/validation messaging in `docs/ui-messaging.md`
- [X] T044 [P] Ensure CI runs contract + integration tests in `.github/workflows/ci.yml`
- [X] T045 Run quickstart verification from `specs/007-unlimited-turn-guesses/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T046 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [X] T047 [P] Validate the feature's success-criteria thresholds and record results in `specs/007-unlimited-turn-guesses/quickstart.md`
- [X] T048 [P] Add component-level test coverage for TurnGuessInput in `frontend/src/components/TurnGuessInput/TurnGuessInput.test.tsx`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
- **Polish (Final Phase)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - no dependencies on other stories

### Within User Story 1

- Tests MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test for POST /matches/{matchId}/turns/{turnId}/guesses in backend/tests/contract/turnGuesses.contract.test.ts"
Task: "Contract test for realtime events in backend/tests/contract/turnEvents.contract.test.ts"
Task: "Integration test for multiple invalid guesses in backend/tests/integration/turnGuesses.invalid.test.ts"
Task: "Integration test for valid guess ending turn in backend/tests/integration/turnGuesses.valid.test.ts"
Task: "Integration test for validating indicator delay in backend/tests/integration/turnGuesses.validating.test.ts"
Task: "Integration test for rate limiting cooldown behavior in backend/tests/integration/turnGuesses.rateLimit.test.ts"
Task: "Integration test for near-expiry ordering in backend/tests/integration/turnGuesses.expiry.test.ts"

# Launch all frontend components in parallel:
Task: "Add TurnValidationFeedback component in frontend/src/components/TurnValidationFeedback/TurnValidationFeedback.tsx"
Task: "Add TurnRateLimitNotice component in frontend/src/components/TurnRateLimitNotice/TurnRateLimitNotice.tsx"
Task: "Update TurnGuessInput in frontend/src/components/TurnGuessInput/TurnGuessInput.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Demo if ready

### Incremental Delivery

1. Complete Setup + Foundational ? Foundation ready
2. Add User Story 1 ? Test independently ? Demo
3. Polish phase items as needed

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: Backend guess submission + timer/rate limit
   - Developer B: Frontend feedback components + Storybook
   - Developer C: Contract/integration tests
3. Story completes and integrates independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates (`UCs/`, `SCs/`, `ATs/`) when feature scope touches them
- Avoid vague tasks and cross-story dependencies that break independence
