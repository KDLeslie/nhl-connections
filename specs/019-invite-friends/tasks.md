---

description: "Task list for Invite Friends to Lobby implementation"
---

# Tasks: Invite Friends to Lobby

**Input**: Design documents from `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\019-invite-friends\`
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
- [X] T002 [P] Add invite configuration (expiry 24h, reservation 2m) in `backend/src/config/inviteConfig.ts`
- [X] T003 [P] Add frontend invite configuration (channels, copy) in `frontend/src/config/inviteConfig.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 [P] Define invite data models for `LobbyInvite`, `InviteDelivery`, `FriendPresence` in `backend/src/models/lobbyInvite.ts`
- [X] T005 [P] Add/verify auth + RBAC guard for invite actions in `backend/src/middleware/auth.ts`
- [X] T006 Implement invite delivery service interface in `backend/src/services/inviteDeliveryService.ts`
- [X] T007 Implement invite persistence and state transitions in `backend/src/services/lobbyInviteService.ts`
- [X] T008 Implement presence lookup adapter in `backend/src/services/friendPresenceService.ts`
- [X] T009 Implement realtime event emitter interface for invite events in `backend/src/services/realtime/lobbyInviteEvents.ts`
- [X] T010 Define REST route skeleton for invite endpoints in `backend/src/api/lobbyInviteRoutes.ts`
- [X] T011 [P] Add traceability updates in `UCs/UC-19.md`, `SCs/SC-19.md`, and `ATs/AT-19.md`
- [X] T012 [P] Update CI workflow to run contract + integration suites on push/PR in `.github/workflows/ci.yml`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Invite Friends to Lobby (Priority: P1) MVP

**Goal**: Invite friends from a lobby and handle delivery, acceptance, capacity, late-join, and realtime join outcomes.

**Independent Test**: Invite send, offline handling, delivery failure/retry, capacity full/late-join denial, realtime failure, and successful join are all verified end-to-end.

### Tests for User Story 1 (REQUIRED)

- [X] T013 [P] [US1] Contract test for invite create endpoint in `backend/tests/contract/lobbyInviteCreate.contract.test.ts`
- [X] T014 [P] [US1] Contract test for invite accept endpoint in `backend/tests/contract/lobbyInviteAccept.contract.test.ts`
- [X] T015 [P] [US1] Contract test for invite realtime events in `backend/tests/contract/lobbyInviteRealtime.contract.test.ts`
- [X] T016 [P] [US1] Integration test for invite send + delivery outcomes in `backend/tests/integration/lobbyInviteDelivery.integration.test.ts`
- [X] T017 [P] [US1] Integration test for invite accept (capacity/late-join/realtime failure) in `backend/tests/integration/lobbyInviteAccept.integration.test.ts`
- [X] T018 [P] [US1] Integration test for dependency failure retry behavior in `backend/tests/integration/lobbyInviteDependencyFailure.integration.test.ts`
- [X] T019 [P] [US1] Performance assertion test for SC-001/SC-002 thresholds in `backend/tests/integration/lobbyInvitePerformance.integration.test.ts`

### Implementation for User Story 1

- [X] T020 [P] [US1] Implement invite creation + duplicate prevention in `backend/src/services/lobbyInviteService.ts`
- [X] T021 [P] [US1] Implement delivery orchestration + retry without duplicates in `backend/src/services/inviteDeliveryService.ts`
- [X] T022 [P] [US1] Implement invite acceptance capacity/late-join checks in `backend/src/services/lobbyInviteService.ts`
- [X] T023 [US1] Implement invite endpoints (create/accept) with validation and error mapping in `backend/src/api/lobbyInviteRoutes.ts`
- [X] T024 [P] [US1] Emit realtime events for invite lifecycle in `backend/src/services/realtime/lobbyInviteEvents.ts`
- [X] T025 [P] [US1] Implement frontend API client for invites in `frontend/src/services/lobbyInviteApi.ts`
- [X] T026 [P] [US1] Implement invite friends UI component in `frontend/src/components/InviteFriends/InviteFriends.tsx`
- [X] T027 [P] [US1] Add invite friends Storybook story in `frontend/src/components/InviteFriends/InviteFriends.stories.tsx`
- [X] T028 [US1] Implement invite flow wiring in the private-lobby page (`frontend/src/pages/PrivateLobbyPage.tsx`) to match the current repo structure

**Checkpoint**: User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple parts of the story

- [X] T029 [P] Add file header and function-level documentation for new backend files in `backend/src/api/lobbyInviteRoutes.ts`, `backend/src/services/lobbyInviteService.ts`, and `backend/src/services/inviteDeliveryService.ts`
- [X] T030 [P] Add file header and function-level documentation for new frontend files in `frontend/src/services/lobbyInviteApi.ts` and `frontend/src/components/InviteFriends/InviteFriends.tsx`
- [X] T031 [P] Update quickstart validation notes if flows changed in `specs/019-invite-friends/quickstart.md`
- [X] T032 [P] Update contract docs if endpoint or event shapes changed in `specs/019-invite-friends/contracts/lobby-invite.openapi.yaml` and `specs/019-invite-friends/contracts/realtime-events.md`
- [X] T033 [P] Run `npm test && npm run lint` and capture results in `specs/019-invite-friends/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T034 [P] Add component-level test coverage for InviteFriends in `frontend/src/components/InviteFriends/InviteFriends.test.tsx`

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
- Phase 2 tasks T004, T005, T011, and T012 can run in parallel
- Phase 3 tests T013, T014, T015, T016, T017, T018, and T019 can run in parallel
- Phase 3 implementation tasks T020, T021, T022, T024, T025, T026, and T027 can run in parallel after the foundational checkpoint

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test for invite create endpoint in backend/tests/contract/lobbyInviteCreate.contract.test.ts"
Task: "Contract test for invite accept endpoint in backend/tests/contract/lobbyInviteAccept.contract.test.ts"
Task: "Contract test for invite realtime events in backend/tests/contract/lobbyInviteRealtime.contract.test.ts"
Task: "Integration test for invite send + delivery outcomes in backend/tests/integration/lobbyInviteDelivery.integration.test.ts"
Task: "Integration test for invite accept (capacity/late-join/realtime failure) in backend/tests/integration/lobbyInviteAccept.integration.test.ts"
Task: "Integration test for dependency failure retry behavior in backend/tests/integration/lobbyInviteDependencyFailure.integration.test.ts"
Task: "Performance assertion test for SC-001/SC-002 thresholds in backend/tests/integration/lobbyInvitePerformance.integration.test.ts"

# Launch model/service work for User Story 1 together:
Task: "Implement invite creation + duplicate prevention in backend/src/services/lobbyInviteService.ts"
Task: "Implement delivery orchestration + retry without duplicates in backend/src/services/inviteDeliveryService.ts"
Task: "Emit realtime events for invite lifecycle in backend/src/services/realtime/lobbyInviteEvents.ts"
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
