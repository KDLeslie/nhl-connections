# Tasks: Take Turn Naming Valid Teammate

**Input**: Design documents from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create backend/frontend directory structure per plan with placeholders in `backend/src/.gitkeep` and `frontend/src/.gitkeep`
- [X] T002 [P] Add base test folders with placeholders in `backend/tests/contract/.gitkeep` and `backend/tests/integration/.gitkeep`
- [X] T003 [P] Add baseline frontend test folder placeholder in `frontend/tests/.gitkeep`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [X] T004 Create shared validation error schema for turn submissions in `backend/src/api/errors/turnSubmissionErrors.ts`
- [X] T005 [P] Implement session credential validation middleware in `backend/src/middleware/sessionAuth.ts`
- [X] T006 [P] Add environment/config loader for validation timeouts and realtime endpoints in `backend/src/config/env.ts`
- [X] T007 [P] Implement logging helpers for turn submission events in `backend/src/observability/logger.ts`
- [X] T008 Create turn submission routing module in `backend/src/api/routes/turnRoutes.ts`
- [X] T009 Create realtime turn channel handler scaffold in `backend/src/realtime/turnChannel.ts`
- [X] T010 [P] Define frontend turn-submission service interface in `frontend/src/services/turnSubmission.ts`
- [X] T011 [P] Create shared UI error/notice copy constants in `frontend/src/constants/turnCopy.ts`
- [X] T012 Define traceability mapping note in `backend/src/docs/traceability.md` referencing `UCs/UC-06.md`, `SCs/SC-06.md`, `ATs/AT-06.md`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Submit A Valid Teammate (Priority: P1) MVP

**Goal**: Player can submit a valid teammate name, extend the chain, and advance the turn with clear rejection outcomes and real-time updates.

**Independent Test**: Execute valid, ambiguous, invalid, non-teammate, duplicate, unavailable, and disconnect-on-advance flows and verify chain state, turn progression, and rejection reasons.

### Tests for User Story 1 (REQUIRED)

- [X] T013 [P] [US1] Contract test for submit endpoint in `backend/tests/contract/turnSubmission.openapi.test.ts`
- [X] T014 [P] [US1] Contract test for disambiguation endpoint in `backend/tests/contract/turnDisambiguate.openapi.test.ts`
- [X] T015 [P] [US1] Contract test for realtime turn events in `backend/tests/contract/turnRealtimeEvents.test.ts`
- [X] T016 [P] [US1] Integration test for valid submission and turn advance in `backend/tests/integration/turnSubmitValid.test.ts`
- [X] T017 [P] [US1] Integration test for ambiguous name flow in `backend/tests/integration/turnSubmitAmbiguous.test.ts`
- [X] T018 [P] [US1] Integration test for invalid input and no-link rejection in `backend/tests/integration/turnSubmitInvalid.test.ts`
- [X] T019 [P] [US1] Integration test for duplicate rejection with prior occurrence reference in `backend/tests/integration/turnSubmitDuplicate.test.ts`
- [X] T020 [P] [US1] Integration test for validation-unavailable blocking in `backend/tests/integration/turnSubmitUnavailable.test.ts`
- [X] T021 [P] [US1] Integration test for disconnect-on-advance handling in `backend/tests/integration/turnAdvanceDisconnect.test.ts`

### Implementation for User Story 1

- [X] T022 [P] [US1] Create TurnSubmission model/type in `backend/src/models/TurnSubmission.ts`
- [X] T023 [P] [US1] Create ChainEntry model/type in `backend/src/models/ChainEntry.ts`
- [X] T024 [P] [US1] Create ValidationResult model/type in `backend/src/models/ValidationResult.ts`
- [X] T025 [P] [US1] Create DisambiguationCandidate model/type in `backend/src/models/DisambiguationCandidate.ts`
- [X] T026 [US1] Implement input validation and disambiguation service in `backend/src/services/turnInputService.ts`
- [X] T027 [US1] Implement teammate validation service wrapper in `backend/src/services/teammateValidationService.ts`
- [X] T028 [US1] Implement duplicate detection service in `backend/src/services/turnDuplicateService.ts`
- [X] T029 [US1] Implement validation-unavailable blocking logic in `backend/src/services/turnAvailabilityService.ts`
- [X] T030 [US1] Implement shared submission controller for `POST /api/matches/{matchId}/submissions` in `backend/src/api/controllers/turnSubmissionController.ts`
- [X] T031 [US1] Implement ambiguity-resolution controller for `POST /api/matches/{matchId}/submissions/{submissionId}/resolve-ambiguity` in `backend/src/api/controllers/turnDisambiguateController.ts`
- [X] T032 [US1] Wire turn routes to controllers in `backend/src/api/routes/turnRoutes.ts`
- [X] T033 [US1] Emit realtime events (`submission_validation_result`, `match.turn.state`, `match.turn.advance`) in `backend/src/realtime/turnChannel.ts`
- [X] T034 [US1] Append chain entry and record move metadata in `backend/src/services/chainService.ts`
- [X] T035 [US1] Implement turn advancement with disconnect handling in `backend/src/services/turnAdvanceService.ts`
- [X] T036 [US1] Implement frontend turn submission UI (input, disambiguation, status) in `frontend/src/components/TurnSubmissionPanel/TurnSubmissionPanel.tsx`
- [X] T037 [US1] Add client service calls for submit/disambiguate in `frontend/src/services/turnSubmission.ts`
- [X] T038 [US1] Render rejection reasons and prior occurrence reference in `frontend/src/components/TurnSubmissionPanel/TurnSubmissionPanel.tsx`
- [X] T039 [US1] Add realtime turn state sync handling in `frontend/src/services/turnRealtimeSync.ts`

**Checkpoint**: User Story 1 is fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple tasks in this story

- [X] T040 [P] Add Storybook coverage for turn submission UI component in `frontend/src/components/TurnSubmissionPanel/TurnSubmissionPanel.stories.tsx`
- [X] T041 [P] Add component tests for turn submission UI in `frontend/src/components/TurnSubmissionPanel/TurnSubmissionPanel.test.tsx`
- [X] T042 [P] Update turn flow documentation in `frontend/src/docs/turn-flow.md`
- [X] T043 Add CI workflow updates to run contract + integration tests on push/PR in `.github/workflows/ci.yml`
- [X] T044 Add performance verification for SC-001/SC-002 thresholds in `backend/tests/integration/turnPerformance.test.ts`
- [X] T045 Run quickstart validation steps and record notes in `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T046 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational phase completion
- **Polish (Phase 4)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - no dependencies on other stories

### Parallel Opportunities

- Phase 1 tasks T002 and T003 can run in parallel with T001
- Phase 2 tasks marked [P] can run in parallel after T001
- Phase 3 tests (T013T021) can run in parallel
- Phase 3 model/type tasks (T022T025) can run in parallel

---

## Parallel Example: User Story 1

```bash
Task: "Contract test for submit endpoint in backend/tests/contract/turnSubmission.openapi.test.ts"
Task: "Contract test for disambiguation endpoint in backend/tests/contract/turnDisambiguate.openapi.test.ts"
Task: "Contract test for realtime turn events in backend/tests/contract/turnRealtimeEvents.test.ts"
Task: "Integration test for valid submission and turn advance in backend/tests/integration/turnSubmitValid.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Run contract + integration tests for UC-06

### Incremental Delivery

1. Setup + Foundational -> Foundation ready
2. User Story 1 -> Test independently -> Demo turn submission flow
3. Polish -> Validate documentation and Storybook

---

## Notes

- [P] tasks = different files, no dependencies
- [US1] label maps task to User Story 1 for traceability
- Contract tests are required because new API/realtime contracts were created
- Follow `style_guides/google_js_style_guide.md` and `style_guides/react_style_guide.md`

---

## Phase 6: UC-06 UX Navigation Remediation

**Purpose**: Move the single-page shell to route-based navigation and enforce lobby-entry expectations from the latest UC-06 feedback.

- [X] T047 [US1] Refactor app shell into route-based pages with top-right auth controls and corner tabs in `frontend/src/App.tsx`
- [X] T048 [US1] Implement dashboard-only home layout with public/private lobby cards and private-code join control in `frontend/src/App.tsx`
- [X] T049 [US1] Add post-auth intent redirect handling and private-lobby create redirect semantics in `frontend/src/App.tsx`
- [X] T050 [US1] Add auto-create support for private lobby host page after redirect-based login in `frontend/src/pages/PrivateLobbyPage.tsx`
- [X] T051 [US1] Update app-shell styling for routed layout, dashboard cards, and tabbed corner navigation in `frontend/src/app.css`
- [X] T052 [US1] Replace app-shell integration tests with route/navigation coverage in `frontend/src/App.test.tsx` and `frontend/src/App.coverage.test.tsx`
- [X] T053 [US1] Auto-start guest session fallback for private invite links without prior login in `frontend/src/App.tsx` and `frontend/src/App.test.tsx`
- [X] T054 [US1] Promote active private match to primary stage and move participant/chat tools to collapsible secondary panels in `frontend/src/pages/PrivateLobbyPage.tsx`, `frontend/src/App.tsx`, and `frontend/src/app.css`
- [X] T055 [US1] Enforce in-match support-only lobby view after Join Match so only participants/chat/invite tools remain visible in `frontend/src/App.tsx`, `frontend/src/pages/PrivateLobbyPage.tsx`, and `frontend/src/app.css`
