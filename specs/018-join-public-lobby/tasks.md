---

description: "Task list for Join Public Lobby implementation"
---

# Tasks: Join Public Lobby

**Input**: Design documents from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\018-join-public-lobby\`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Confirm `backend/` and `frontend/` base folders exist per plan.md structure (create if missing) in `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\backend\` and `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\frontend\`
- [X] T002 [P] Ensure backend config includes public lobby join settings (timeouts, idempotency window) in `backend/src/config/publicLobbyConfig.ts`
- [X] T003 [P] Ensure frontend config includes matchmaking endpoints in `frontend/src/config/publicLobbyConfig.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 [P] Define shared error model for join failures in `backend/src/models/publicLobbyErrors.ts`
- [X] T005 [P] Add/verify auth + RBAC guard for join actions in `backend/src/middleware/auth.ts`
- [X] T006 [P] Create data models for `PublicLobby`, `MatchmakingRequest`, `LobbyAssignment`, and `JoinAttempt` in `backend/src/models/publicLobby.ts`
- [X] T007 Implement join-attempt deduplication service in `backend/src/services/joinAttemptService.ts`
- [X] T008 Implement matchmaking selection interface and stubs in `backend/src/services/matchmakingService.ts`
- [X] T009 Implement realtime event emitter interface for public lobby events in `backend/src/services/realtime/publicLobbyEvents.ts`
- [X] T010 Define REST route skeleton for join endpoint in `backend/src/api/publicLobbyRoutes.ts`
- [X] T011 [P] Add traceability note updates in `UCs/UC-18.md`, `SCs/SC-18.md`, and `ATs/AT-18.md`
- [X] T012 [P] Add CI workflow task to run contract + integration tests on push/PR in `.github/workflows/ci.yml`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Join Public Lobby (Priority: P1) MVP

**Goal**: Enable a player to join a public lobby via matchmaking, handle no-availability, retries, connection failures, and auth failures.

**Independent Test**: Join succeeds when a lobby is available; no-lobby path offers choices; full-lobby race retries; auth failure denies entry; connection failure leaves no ghost participants.

### Tests for User Story 1 (REQUIRED)

- [X] T013 [P] [US1] Contract test for `POST /lobbies/public/join` in `backend/tests/contract/publicLobbyJoin.contract.test.ts`
- [X] T014 [P] [US1] Contract test for realtime events in `backend/tests/contract/publicLobbyRealtime.contract.test.ts`
- [X] T015 [P] [US1] Integration test for join flow in `backend/tests/integration/publicLobbyJoin.integration.test.ts`
- [X] T016 [P] [US1] Integration test for dependency failure retry behavior in `backend/tests/integration/publicLobbyDependencyFailure.integration.test.ts`
- [X] T017 [P] [US1] Performance assertion test for SC-001/SC-003 thresholds in `backend/tests/integration/publicLobbyPerformance.integration.test.ts`

### Implementation for User Story 1

- [X] T018 [P] [US1] Implement matchmaking filtering and compatibility rules in `backend/src/services/matchmakingService.ts`
- [X] T019 [P] [US1] Implement join assignment and idempotency handling in `backend/src/services/joinAttemptService.ts`
- [X] T020 [US1] Implement join endpoint handler (request validation, error mapping, response shape) in `backend/src/api/publicLobbyRoutes.ts`
- [X] T021 [P] [US1] Emit realtime events for assigned/no_lobby/retrying/connection_failed/state_sync in `backend/src/services/realtime/publicLobbyEvents.ts`
- [X] T022 [P] [US1] Implement frontend API client for join in `frontend/src/services/publicLobbyApi.ts`
- [X] T023 [P] [US1] Implement join public lobby UI component in `frontend/src/components/JoinPublicLobby/JoinPublicLobby.tsx`
- [X] T024 [P] [US1] Add join public lobby Storybook story in `frontend/src/components/JoinPublicLobby/JoinPublicLobby.stories.tsx`
- [X] T025 [US1] Wire join flow into page routing in `frontend/src/pages/MatchmakingPage.tsx`

**Checkpoint**: User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple parts of the story

- [X] T026 [P] Add file header and function-level documentation for new backend files in `backend/src/api/publicLobbyRoutes.ts`, `backend/src/services/joinAttemptService.ts`, and `backend/src/services/matchmakingService.ts`
- [X] T027 [P] Add file header and function-level documentation for new frontend files in `frontend/src/services/publicLobbyApi.ts` and `frontend/src/components/JoinPublicLobby/JoinPublicLobby.tsx`
- [X] T028 [P] Update quickstart validation notes if flows changed in `specs/018-join-public-lobby/quickstart.md`
- [X] T029 [P] Update contract docs if endpoint or event shapes changed in `specs/018-join-public-lobby/contracts/public-lobby.openapi.yaml` and `specs/018-join-public-lobby/contracts/realtime-events.md`
- [X] T030 [P] Run `npm test && npm run lint` and capture results in `specs/018-join-public-lobby/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T031 [P] Add component-level test coverage for JoinPublicLobby in `frontend/src/components/JoinPublicLobby/JoinPublicLobby.test.tsx`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational phase completion
- **Polish (Phase 4)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2)

### Parallel Opportunities

- Phase 1 tasks T002 and T003 can run in parallel
- Phase 2 tasks T004, T005, T006, T011, and T012 can run in parallel
- Phase 3 tests T013, T014, T015, T016, and T017 can run in parallel
- Phase 3 implementation tasks T018, T019, T021, T022, T023, and T024 can run in parallel after the foundational checkpoint

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test for POST /lobbies/public/join in backend/tests/contract/publicLobbyJoin.contract.test.ts"
Task: "Contract test for realtime events in backend/tests/contract/publicLobbyRealtime.contract.test.ts"
Task: "Integration test for join flow in backend/tests/integration/publicLobbyJoin.integration.test.ts"
Task: "Integration test for dependency failure retry behavior in backend/tests/integration/publicLobbyDependencyFailure.integration.test.ts"
Task: "Performance assertion test for SC-001/SC-003 thresholds in backend/tests/integration/publicLobbyPerformance.integration.test.ts"

# Launch model/service work for User Story 1 together:
Task: "Implement matchmaking filtering and compatibility rules in backend/src/services/matchmakingService.ts"
Task: "Implement join assignment and idempotency handling in backend/src/services/joinAttemptService.ts"
Task: "Emit realtime events in backend/src/services/realtime/publicLobbyEvents.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational
2. Add User Story 1 -> Test independently -> Deploy/Demo
3. Polish and cross-cutting updates

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates (`UCs/`, `SCs/`, `ATs/`) when feature scope touches them
