# Tasks: Join Real-Time Multiplayer Match

**Input**: Design documents from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\005-join-realtime-match\`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create backend/frontend directory structure per plan with placeholders in `backend/src/.gitkeep` and `frontend/src/.gitkeep`
- [ ] T002 [P] Add base test folders with placeholders in `backend/tests/contract/.gitkeep` and `backend/tests/integration/.gitkeep`
- [ ] T003 [P] Add baseline frontend test folder placeholder in `frontend/tests/.gitkeep`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [ ] T004 Create shared error response schema for join failures in `backend/src/api/errors/joinErrors.ts`
- [ ] T005 [P] Implement session credential validation middleware in `backend/src/middleware/sessionAuth.ts`
- [ ] T006 [P] Add environment/config loader for realtime endpoints and timeouts in `backend/src/config/env.ts`
- [ ] T007 [P] Implement logging helpers for join flow events in `backend/src/observability/logger.ts`
- [ ] T008 Create match join routing module in `backend/src/api/routes/matchRoutes.ts`
- [ ] T009 Create realtime channel handler scaffold in `backend/src/realtime/matchChannel.ts`
- [ ] T010 [P] Define frontend join-flow service interface in `frontend/src/services/matchJoin.ts`
- [ ] T011 [P] Create shared UI error/notice copy constants in `frontend/src/constants/joinCopy.ts`
- [ ] T012 Define traceability mapping note in `backend/src/docs/traceability.md` referencing `UCs/UC-05.md`, `SCs/SC-05.md`, `ATs/AT-05.md`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Join A Live Match (Priority: P1) MVP

**Goal**: Player can join a live match via random matchmaking or private lobby and receive synchronized match state with clear error handling.

**Independent Test**: Execute random and private join flows and verify state sync or explicit rejection outcomes within the specified timeout.

### Tests for User Story 1 (REQUIRED)

- [ ] T013 [P] [US1] Contract test for join API schema in `backend/tests/contract/joinMatch.openapi.test.ts` (covers `/matches/join` request/response)
- [ ] T014 [P] [US1] Contract test for realtime join events in `backend/tests/contract/realtime-events.test.ts`
- [ ] T015 [P] [US1] Integration test for Random Match join flow in `backend/tests/integration/joinRandomMatch.test.ts`
- [ ] T016 [P] [US1] Integration test for Private Lobby join flow in `backend/tests/integration/joinPrivateLobby.test.ts`
- [ ] T017 [P] [US1] Integration test for failure paths (invalid code, full lobby, timeout, late-join disallowed) in `backend/tests/integration/joinFailures.test.ts`

### Implementation for User Story 1

- [ ] T018 [P] [US1] Create JoinRequest model/type in `backend/src/models/JoinRequest.ts`
- [ ] T019 [P] [US1] Create MatchSession model/type in `backend/src/models/MatchSession.ts`
- [ ] T020 [P] [US1] Create Lobby model/type in `backend/src/models/Lobby.ts`
- [ ] T021 [P] [US1] Create PlayerSlot model/type in `backend/src/models/PlayerSlot.ts`
- [ ] T022 [P] [US1] Create SessionStateSnapshot model/type in `backend/src/models/SessionStateSnapshot.ts`
- [ ] T023 [US1] Implement join validation service (code, capacity, late-join rules) in `backend/src/services/joinValidationService.ts`
- [ ] T024 [US1] Implement matchmaking/join placement service wrapper in `backend/src/services/joinPlacementService.ts`
- [ ] T025 [US1] Implement join controller/handler for `/matches/join` in `backend/src/api/controllers/joinMatchController.ts`
- [ ] T026 [US1] Wire join route to controller in `backend/src/api/routes/matchRoutes.ts`
- [ ] T027 [US1] Emit realtime events (`match.join.accepted`, `match.join.rejected`, `match.state.sync`) in `backend/src/realtime/matchChannel.ts`
- [ ] T028 [US1] Implement duplicate-join suppression logic in `backend/src/services/joinDeduplicationService.ts`
- [ ] T029 [US1] Implement frontend Join Match page (random/private toggle + lobby code input) in `frontend/src/pages/JoinMatchPage.tsx`
- [ ] T030 [US1] Add join-flow state management and API calls in `frontend/src/services/matchJoin.ts`
- [ ] T031 [US1] Render join outcome messaging and retry actions in `frontend/src/components/JoinMatchStatus/JoinMatchStatus.tsx`
- [ ] T032 [US1] Add realtime state sync handling in `frontend/src/services/realtimeMatchSync.ts`
- [ ] T033 [US1] Add component tests for JoinMatchStatus in `frontend/src/components/JoinMatchStatus/JoinMatchStatus.test.tsx`
- [ ] T034 [US1] Display session type (guest or registered) in join outcome UI in `frontend/src/components/JoinMatchStatus/JoinMatchStatus.tsx`

**Checkpoint**: User Story 1 is fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple tasks in this story

- [ ] T035 [P] Add Storybook coverage for join UI components in `frontend/src/components/JoinMatchStatus/JoinMatchStatus.stories.tsx`
- [ ] T036 [P] Update join flow documentation in `frontend/src/docs/join-flow.md`
- [ ] T037 Add CI workflow updates to run contract + integration tests on push/PR in `.github/workflows/ci.yml`
- [ ] T038 Add performance verification script for SC-001..SC-004 thresholds in `backend/tests/integration/joinMetrics.test.ts`
- [ ] T039 Run quickstart validation steps and record notes in `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\005-join-realtime-match\quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T040 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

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
- Phase 3 tests (T013-T017) can run in parallel
- Phase 3 model/type tasks (T018-T022) can run in parallel

---

## Parallel Example: User Story 1

```bash
Task: "Contract test for join API schema in backend/tests/contract/joinMatch.openapi.test.ts"
Task: "Contract test for realtime join events in backend/tests/contract/realtime-events.test.ts"
Task: "Integration test for Random Match join flow in backend/tests/integration/joinRandomMatch.test.ts"
Task: "Integration test for Private Lobby join flow in backend/tests/integration/joinPrivateLobby.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Run contract + integration tests for UC-05

### Incremental Delivery

1. Setup + Foundational -> Foundation ready
2. User Story 1 -> Test independently -> Demo join flow
3. Polish -> Validate documentation and Storybook

---

## Notes

- [P] tasks = different files, no dependencies
- [US1] label maps task to User Story 1 for traceability
- Contract tests are required because new API/realtime contracts were created
- Follow `style_guides/google_js_style_guide.md` and `style_guides/react_style_guide.md`
