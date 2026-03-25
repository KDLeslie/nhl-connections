# Tasks: Invite Friends to Spectate

**Input**: Design documents from `/specs/020-invite-spectate/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Confirm backend route registration points for spectate invites in `backend/src/api/server.js`
- [X] T002 [P] Create feature folder skeletons in `backend/src/services/spectate/` and `backend/src/api/spectate/`
- [X] T003 [P] Create frontend component folder skeleton in `frontend/src/components/spectateInvite/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**?? CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Implement/extend RBAC guard for `spectate_invite` permission in `backend/src/middleware/rbac.js`
- [X] T005 [P] Add error-code mapping utilities for spectate invites in `backend/src/api/errors/spectateInviteErrors.js`
- [X] T006 [P] Add notification channel adapter interface for spectate invites in `backend/src/notifications/spectateInviteNotifier.js`
- [X] T007 [P] Add realtime event emitter helpers for spectate invites in `backend/src/realtime/spectateInviteEvents.js`
- [X] T008 [P] Define invite persistence helpers in `backend/src/services/spectate/spectateInviteRepository.js`
- [X] T009 [P] Add friends presence query adapter in `backend/src/services/friends/friendsPresenceService.js`
- [X] T010 [P] Define traceability mapping note in `specs/020-invite-spectate/quickstart.md` (UC/SC/AT references)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Invite Friends to Spectate (Priority: P1) ?? MVP

**Goal**: Allow active match players to invite friends to spectate with delivery, acceptance, capacity/match-end validation, realtime gating, and input blocking.

**Independent Test**: Invite, deliver/queue, accept, enforce capacity and match-end rejection, handle realtime failures, and ensure spectator input is blocked.

### Tests for User Story 1 (REQUIRED) ??

- [X] T011 [P] [US1] Contract test for invite creation endpoint in `backend/tests/contract/spectate-invite-create.contract.test.js`
- [X] T012 [P] [US1] Contract test for invite accept endpoint in `backend/tests/contract/spectate-invite-accept.contract.test.js`
- [X] T013 [P] [US1] Contract test for realtime events in `backend/tests/contract/spectate-invite-realtime.contract.test.js`
- [X] T014 [P] [US1] Integration test for online invite flow in `backend/tests/integration/spectate-invite-online.test.js`
- [X] T015 [P] [US1] Integration test for offline queue + expiry in `backend/tests/integration/spectate-invite-offline-queue.test.js`
- [X] T016 [P] [US1] Integration test for capacity reached rejection in `backend/tests/integration/spectate-invite-capacity.test.js`
- [X] T017 [P] [US1] Integration test for match-end rejection in `backend/tests/integration/spectate-invite-match-end.test.js`
- [X] T018 [P] [US1] Integration test for delivery failure retry policy in `backend/tests/integration/spectate-invite-delivery-retry.test.js`
- [X] T019 [P] [US1] Integration test for realtime connection failure + retry in `backend/tests/integration/spectate-invite-realtime-failure.test.js`
- [X] T020 [P] [US1] Integration test for duplicate invite prevention in `backend/tests/integration/spectate-invite-duplicate.test.js`
- [X] T021 [P] [US1] Integration test for unauthorized invite rejection in `backend/tests/integration/spectate-invite-unauthorized.test.js`
- [X] T022 [P] [US1] Performance test for invite delivery latency in `backend/tests/integration/spectate-invite-delivery-latency.test.js`
- [X] T023 [P] [US1] Performance test for invite acceptance latency in `backend/tests/integration/spectate-invite-accept-latency.test.js`
- [X] T024 [P] [US1] Frontend integration test for spectator input blocked + restricted view in `frontend/tests/integration/spectate-invite-ui.test.tsx`

### Implementation for User Story 1

- [X] T025 [P] [US1] Implement SpectateInvite model in `backend/src/models/SpectateInvite.js`
- [X] T026 [P] [US1] Implement SpectatorSession model in `backend/src/models/SpectatorSession.js`
- [X] T027 [P] [US1] Implement SpectatorPresence model in `backend/src/models/SpectatorPresence.js`
- [X] T028 [US1] Implement invite creation service in `backend/src/services/spectate/spectateInviteService.js`
- [X] T029 [US1] Implement invite acceptance service (capacity + match-end validation) in `backend/src/services/spectate/spectateInviteAcceptanceService.js`
- [X] T030 [US1] Implement realtime join gating and state sync orchestration in `backend/src/services/spectate/spectateRealtimeJoinService.js`
- [X] T031 [US1] Implement offline queue delivery worker in `backend/src/services/spectate/spectateInviteQueueWorker.js`
- [X] T032 [US1] Implement delivery failure retry policy in `backend/src/services/spectate/spectateInviteRetryPolicy.js`
- [X] T033 [US1] Implement API handlers for invite create/accept in `backend/src/api/spectate/spectateInviteRoutes.js`
- [X] T034 [US1] Wire spectate invite routes into the API server in `backend/src/api/server.js`
- [X] T035 [US1] Emit realtime events for invite lifecycle in `backend/src/realtime/spectateInviteEvents.js`
- [X] T036 [US1] Implement notification delivery for invite lifecycle in `backend/src/notifications/spectateInviteNotifier.js`
- [X] T037 [US1] Block spectator gameplay inputs in `backend/src/services/match/spectatorInputGuard.js`
- [X] T038 [US1] Filter spectator-visible state (remove validation details/private chat) in `backend/src/services/spectate/spectateStateFilter.js`
- [X] T039 [US1] Expose match-scoped spectate friend list with online/offline state in `backend/src/api/spectate/spectateInviteRoutes.js`
- [X] T040 [US1] Bind shared invite copy/config for the frontend spectate roster in `frontend/src/config/inviteConfig.ts`
- [X] T041 [US1] Add frontend invite panel UI in `frontend/src/components/spectateInvite/SpectateInvitePanel.tsx`
- [X] T042 [US1] Bind friends list + online status in invite panel in `frontend/src/components/spectateInvite/SpectateInvitePanel.tsx`
- [X] T043 [US1] Add frontend invite service client in `frontend/src/services/spectateInviteClient.ts`
- [X] T044 [US1] Add spectator-mode banner and input disabled UI in `frontend/src/components/spectateInvite/SpectatorModeBanner.tsx`
- [X] T045 [US1] Add Storybook stories for invite panel in `frontend/src/components/spectateInvite/SpectateInvitePanel.stories.tsx`

**Checkpoint**: User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T046 [P] Add structured logging and metrics hooks for invite delivery, queue depth, and join failures in `backend/src/services/spectate/spectateInviteMetrics.js`
- [X] T047 [P] Update documentation headers and function docs in `backend/src/services/spectate/*.js` and `frontend/src/components/spectateInvite/*.tsx`
- [X] T048 Run quickstart validation steps in `specs/020-invite-spectate/quickstart.md` and record results in `specs/020-invite-spectate/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T049 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [X] T050 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [X] T051 [P] Add component-level test coverage for SpectateInvitePanel, SpectatorModeBanner in `frontend/src/components/spectateInvite/SpectateInvitePanel.test.tsx` and `frontend/src/components/spectateInvite/SpectatorModeBanner.test.tsx`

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
Task: "Contract test for invite creation endpoint in backend/tests/contract/spectate-invite-create.contract.test.ts"
Task: "Contract test for invite accept endpoint in backend/tests/contract/spectate-invite-accept.contract.test.ts"
Task: "Contract test for realtime events in backend/tests/contract/spectate-invite-realtime.contract.test.ts"

# Launch all models for User Story 1 together:
Task: "Implement SpectateInvite model in backend/src/models/SpectateInvite.ts"
Task: "Implement SpectatorSession model in backend/src/models/SpectatorSession.ts"
Task: "Implement SpectatorPresence model in backend/src/models/SpectatorPresence.ts"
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
