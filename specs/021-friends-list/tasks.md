# Tasks: Maintain a Friends List

**Input**: Design documents from `/specs/021-friends-list/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Confirm backend route registration points for friends APIs in `backend/src/api/routes.ts`
- [ ] T002 [P] Create feature folder skeletons in `backend/src/services/friends/` and `backend/src/api/friends/`
- [ ] T003 [P] Create frontend component folder skeleton in `frontend/src/components/friends/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**?? CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Implement/extend RBAC guard for friends endpoints in `backend/src/middleware/rbac.ts`
- [ ] T005 [P] Add error-code mapping utilities for friends flows in `backend/src/api/errors/friendsErrors.ts`
- [ ] T006 [P] Add notification adapter for friend requests in `backend/src/notifications/friendRequestNotifier.ts`
- [ ] T007 [P] Add realtime event emitter helpers in `backend/src/realtime/friendsEvents.ts`
- [ ] T008 [P] Define SQLite access helpers for friend requests in `backend/src/services/friends/friendRequestRepository.ts`
- [ ] T009 [P] Define SQLite access helpers for friendships in `backend/src/services/friends/friendshipRepository.ts`
- [ ] T010 [P] Add presence query adapter in `backend/src/services/friends/friendPresenceService.ts`
- [ ] T011 [P] Define traceability mapping note in `specs/021-friends-list/quickstart.md` (UC/SC/AT references)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Maintain Friends List (Priority: P1) ?? MVP

**Goal**: Allow registered users to view, add, and remove friends with request lifecycle, duplicate prevention, and synchronized lists.

**Independent Test**: View list, search, send request, accept/decline/expire, prevent duplicates/self-add, remove friend, and validate sync and errors.

### Tests for User Story 1 (REQUIRED) ??

- [ ] T012 [P] [US1] Contract test for friends list endpoint in `backend/tests/contract/friends-list.contract.test.ts`
- [ ] T013 [P] [US1] Contract test for user search endpoint in `backend/tests/contract/friends-search.contract.test.ts`
- [ ] T014 [P] [US1] Contract test for friend request create endpoint in `backend/tests/contract/friends-request-create.contract.test.ts`
- [ ] T015 [P] [US1] Contract test for accept/decline endpoints in `backend/tests/contract/friends-request-respond.contract.test.ts`
- [ ] T016 [P] [US1] Contract test for remove friend endpoint in `backend/tests/contract/friends-remove.contract.test.ts`
- [ ] T017 [P] [US1] Contract test for realtime events in `backend/tests/contract/friends-realtime.contract.test.ts`
- [ ] T018 [P] [US1] Integration test for list view + presence indicator in `backend/tests/integration/friends-list.test.ts`
- [ ] T019 [P] [US1] Integration test for add friend success path in `backend/tests/integration/friends-request-accept.test.ts`
- [ ] T020 [P] [US1] Integration test for user-not-found + already-friends + self-add in `backend/tests/integration/friends-request-errors.test.ts`
- [ ] T021 [P] [US1] Integration test for duplicate request prevention in `backend/tests/integration/friends-request-duplicate.test.ts`
- [ ] T022 [P] [US1] Integration test for decline + expire paths in `backend/tests/integration/friends-request-expire.test.ts`
- [ ] T023 [P] [US1] Integration test for remove friend in `backend/tests/integration/friends-remove.test.ts`
- [ ] T024 [P] [US1] Integration test for service unavailable in `backend/tests/integration/friends-service-unavailable.test.ts`
- [ ] T025 [P] [US1] Performance test for list view latency in `backend/tests/integration/friends-list-latency.test.ts`
- [ ] T026 [P] [US1] Performance test for request delivery latency in `backend/tests/integration/friends-request-latency.test.ts`
- [ ] T027 [P] [US1] Frontend integration test for friends UI in `frontend/tests/integration/friends-ui.test.tsx`

### Implementation for User Story 1

- [ ] T028 [P] [US1] Implement FriendRequest model in `backend/src/models/FriendRequest.ts`
- [ ] T029 [P] [US1] Implement Friendship model in `backend/src/models/Friendship.ts`
- [ ] T030 [P] [US1] Implement FriendPresence model in `backend/src/models/FriendPresence.ts`
- [ ] T031 [US1] Implement friends list service in `backend/src/services/friends/friendsListService.ts`
- [ ] T032 [US1] Implement friend search service in `backend/src/services/friends/friendSearchService.ts`
- [ ] T033 [US1] Implement friend request service in `backend/src/services/friends/friendRequestService.ts`
- [ ] T034 [US1] Implement request accept/decline service in `backend/src/services/friends/friendRequestResponseService.ts`
- [ ] T035 [US1] Implement request expiry worker in `backend/src/services/friends/friendRequestExpiryWorker.ts`
- [ ] T036 [US1] Implement remove friend service in `backend/src/services/friends/friendRemoveService.ts`
- [ ] T037 [US1] Implement API handlers for friends endpoints in `backend/src/api/friends/friendsRoutes.ts`
- [ ] T038 [US1] Wire friends routes into API router in `backend/src/api/routes.ts`
- [ ] T039 [US1] Emit realtime events for friend requests and presence in `backend/src/realtime/friendsEvents.ts`
- [ ] T040 [US1] Implement friend request notifications in `backend/src/notifications/friendRequestNotifier.ts`
- [ ] T041 [US1] Enforce max friends cap in `backend/src/services/friends/friendsLimitPolicy.ts`
- [ ] T042 [US1] Enforce idempotency handling for POST endpoints in `backend/src/services/friends/friendsIdempotencyService.ts`
- [ ] T043 [US1] Apply privacy filtering to friends list responses in `backend/src/services/friends/friendsListService.ts`
- [ ] T044 [US1] Redact notification payload fields in `backend/src/notifications/friendRequestNotifier.ts`
- [ ] T045 [US1] Add frontend friends list UI in `frontend/src/components/friends/FriendsList.tsx`
- [ ] T046 [US1] Add frontend friend search/add UI in `frontend/src/components/friends/AddFriendForm.tsx`
- [ ] T047 [US1] Add frontend requests inbox UI in `frontend/src/components/friends/FriendRequests.tsx`
- [ ] T048 [US1] Add frontend friends service client in `frontend/src/services/friendsClient.ts`
- [ ] T049 [US1] Add Storybook stories for friends components in `frontend/src/components/friends/FriendsList.stories.tsx`

**Checkpoint**: User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T050 [P] Add structured logging and metrics hooks for friends requests and list view in `backend/src/services/friends/friendsMetrics.ts`
- [ ] T051 [P] Add CI workflow gate for contract + integration tests in `.github/workflows/ci.yml`
- [ ] T052 [P] Update documentation headers and function docs in `backend/src/services/friends/*.ts` and `frontend/src/components/friends/*.tsx`
- [ ] T053 Run quickstart validation steps in `specs/021-friends-list/quickstart.md` and record results in `specs/021-friends-list/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T054 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [ ] T055 [P] Add component-level test coverage for AddFriendForm, FriendRequests, FriendsList in `frontend/src/components/friends/AddFriendForm.test.tsx` and `frontend/src/components/friends/FriendRequests.test.tsx` and `frontend/src/components/friends/FriendsList.test.tsx`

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
# Launch all contract tests for User Story 1 together:
Task: "Contract test for friends list endpoint in backend/tests/contract/friends-list.contract.test.ts"
Task: "Contract test for user search endpoint in backend/tests/contract/friends-search.contract.test.ts"
Task: "Contract test for friend request create endpoint in backend/tests/contract/friends-request-create.contract.test.ts"
Task: "Contract test for accept/decline endpoints in backend/tests/contract/friends-request-respond.contract.test.ts"
Task: "Contract test for remove friend endpoint in backend/tests/contract/friends-remove.contract.test.ts"
Task: "Contract test for realtime events in backend/tests/contract/friends-realtime.contract.test.ts"

# Launch all models for User Story 1 together:
Task: "Implement FriendRequest model in backend/src/models/FriendRequest.ts"
Task: "Implement Friendship model in backend/src/models/Friendship.ts"
Task: "Implement FriendPresence model in backend/src/models/FriendPresence.ts"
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

1. Complete Setup + Foundational ? Foundation ready
2. Add User Story 1 ? Test independently ? Deploy/Demo (MVP!)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates (`UCs/`, `SCs/`, `ATs/`) when feature scope touches them
- Avoid vague tasks; every task must name a file path
