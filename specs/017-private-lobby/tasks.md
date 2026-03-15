---

description: "Task list for Create Private Lobby"
---

# Tasks: Create Private Lobby

**Input**: Design documents from `/specs/017-private-lobby/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Verify and use existing backend/frontend base entrypoints in `backend/src/api/server.js` and `frontend/src/main.tsx`
- [X] T002 [P] Add lobby configuration defaults (max players, timer bounds, idempotency window, grace window) in `backend/src/config/lobby.ts`
- [X] T003 [P] Add backend lobby types and error enums in `backend/src/types/lobby.ts`
- [X] T004 [P] Add frontend lobby types in `frontend/src/types/lobby.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [X] T005 [P] Implement RBAC guard for lobby endpoints in `backend/src/middleware/requireRole.ts`
- [X] T006 [P] Implement idempotency middleware for lobby creation in `backend/src/middleware/idempotencyKey.ts`
- [X] T007 [P] Implement lobby rate-limit middleware with `retryAfterSeconds` in `backend/src/middleware/lobbyRateLimit.ts`
- [X] T008 [P] Implement invite code generator with expiry handling in `backend/src/services/inviteCodeService.ts`
- [X] T009 [P] Implement lobby ID generator with collision handling in `backend/src/services/lobbyIdService.ts`
- [X] T010 [P] Implement lobby error catalog and mapper in `backend/src/services/lobbyErrorCatalog.ts`
- [X] T011 [P] Implement lobby repository/storage adapter in `backend/src/services/lobbyRepository.ts`
- [X] T012 [P] Implement realtime lobby events publisher in `backend/src/services/realtime/lobbyEvents.ts`
- [X] T013 [P] Implement lobby connection retry tracker in `backend/src/services/lobbyConnectionService.ts`
- [X] T014 [P] Update CI to include lobby contract/integration tests in `.github/workflows/ci.yml`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create Private Lobby (Priority: P1) MVP

**Goal**: Allow registered users to create private lobbies with invite-only access, pre-match host controls, and deterministic recovery behavior.

**Independent Test**: Create lobby, verify invite-only visibility, regenerate invite, remove participant, handle collisions, and retry connection without duplicate lobbies.

### Tests for User Story 1 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T015 [P] [US1] Contract test for `POST /lobbies/private` in `backend/tests/contract/private-lobby-create.contract.test.ts`
- [X] T016 [P] [US1] Contract test for `POST /lobbies/private/{lobbyId}/invite/regenerate` in `backend/tests/contract/private-lobby-invite-regenerate.contract.test.ts`
- [X] T017 [P] [US1] Contract test for `DELETE /lobbies/private/{lobbyId}/participants/{participantId}` in `backend/tests/contract/private-lobby-remove-participant.contract.test.ts`
- [X] T018 [P] [US1] Contract test for `POST /lobbies/private/{lobbyId}/connect` in `backend/tests/contract/private-lobby-connect.contract.test.ts`
- [X] T019 [P] [US1] Contract test for realtime lobby events in `backend/tests/contract/private-lobby-events.contract.test.ts`
- [X] T020 [P] [US1] Integration test for create lobby success + invite-only visibility in `backend/tests/integration/private-lobby-create.integration.test.ts`
- [X] T021 [P] [US1] Integration test for invalid settings and bounds in `backend/tests/integration/private-lobby-validation.integration.test.ts`
- [X] T022 [P] [US1] Integration test for ID collision and idempotent create behavior in `backend/tests/integration/private-lobby-idempotency.integration.test.ts`
- [X] T023 [P] [US1] Integration test for invite regeneration and invalidation in `backend/tests/integration/private-lobby-invite-regenerate.integration.test.ts`
- [X] T024 [P] [US1] Integration test for remove participant before match start in `backend/tests/integration/private-lobby-remove-participant.integration.test.ts`
- [X] T025 [P] [US1] Integration test for realtime connect failure and retry reuse in `backend/tests/integration/private-lobby-connection-retry.integration.test.ts`
- [X] T026 [P] [US1] Integration test for grace-window expiry and expiration outcome in `backend/tests/integration/private-lobby-grace-window.integration.test.ts`

### Implementation for User Story 1

- [X] T027 [P] [US1] Implement lobby domain models in `backend/src/models/lobby.ts`
- [X] T028 [US1] Implement create lobby service in `backend/src/services/lobbyCreateService.ts`
- [X] T029 [US1] Implement invite regeneration service in `backend/src/services/lobbyInviteService.ts`
- [X] T030 [US1] Implement participant removal service in `backend/src/services/lobbyParticipantService.ts`
- [X] T031 [US1] Implement lobby connect service in `backend/src/services/lobbyConnectService.ts`
- [X] T032 [US1] Implement create lobby API handler in `backend/src/api/privateLobbyCreate.ts`
- [X] T033 [US1] Implement invite regeneration API handler in `backend/src/api/privateLobbyInviteRegenerate.ts`
- [X] T034 [US1] Implement participant removal API handler in `backend/src/api/privateLobbyRemoveParticipant.ts`
- [X] T035 [US1] Implement lobby connect API handler in `backend/src/api/privateLobbyConnect.ts`
- [X] T036 [US1] Register lobby routes with auth, idempotency, and rate-limit in `backend/src/api/router.ts`
- [X] T037 [US1] Emit lobby events (created, invite regenerated, participant removed, connection failed) in `backend/src/services/realtime/lobbyEvents.ts`
- [X] T038 [US1] Add lobby API client in `frontend/src/services/privateLobbyService.ts`
- [X] T039 [US1] Wire realtime lobby events in `frontend/src/services/realtime/lobbyEvents.ts`
- [X] T040 [P] [US1] Add Create Lobby form component in `frontend/src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.tsx`
- [X] T041 [P] [US1] Add Invite panel component in `frontend/src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.tsx`
- [X] T042 [P] [US1] Add Participants list component in `frontend/src/components/PrivateLobbyParticipants/PrivateLobbyParticipants.tsx`
- [X] T043 [P] [US1] Add Lobby status banner component in `frontend/src/components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner.tsx`
- [X] T044 [P] [US1] Add component test for Create Lobby form in `frontend/src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.test.tsx`
- [X] T045 [P] [US1] Add component test for Invite panel in `frontend/src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.test.tsx`
- [X] T046 [P] [US1] Add component test for Participants list in `frontend/src/components/PrivateLobbyParticipants/PrivateLobbyParticipants.test.tsx`
- [X] T047 [P] [US1] Add component test for Status banner in `frontend/src/components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner.test.tsx`
- [X] T048 [US1] Wire lobby screen layout in `frontend/src/pages/PrivateLobbyPage.tsx`
- [X] T049 [P] [US1] Add Storybook story for Create Lobby form in `frontend/src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.stories.tsx`
- [X] T050 [P] [US1] Add Storybook story for Invite panel in `frontend/src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.stories.tsx`
- [X] T051 [P] [US1] Add Storybook story for Participants list in `frontend/src/components/PrivateLobbyParticipants/PrivateLobbyParticipants.stories.tsx`
- [X] T052 [P] [US1] Add Storybook story for Status banner in `frontend/src/components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner.stories.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple parts of the feature

- [X] T053 [P] Update quickstart verification notes in `specs/017-private-lobby/quickstart.md`
- [X] T054 Run quickstart validation steps and record results in `specs/017-private-lobby/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T055 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
- **Polish (Final Phase)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories

### Within User Story 1

- Tests MUST be written and FAIL before implementation
- Models before services
- Services before API handlers
- Backend endpoints before frontend wiring

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel
- Contract + integration tests marked [P] can run in parallel
- UI components, tests, and Storybook tasks marked [P] can run in parallel after API/services are in place

---

## Parallel Example: User Story 1

```bash
# Launch contract tests together:
Task: "Contract test for POST /lobbies/private in backend/tests/contract/private-lobby-create.contract.test.ts"
Task: "Contract test for POST /lobbies/private/{lobbyId}/invite/regenerate in backend/tests/contract/private-lobby-invite-regenerate.contract.test.ts"
Task: "Contract test for realtime lobby events in backend/tests/contract/private-lobby-events.contract.test.ts"

# Launch UI tasks together:
Task: "Add Create Lobby form component in frontend/src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.tsx"
Task: "Add Invite panel component in frontend/src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.tsx"
Task: "Add Storybook story for Create Lobby form in frontend/src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.stories.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Demo or proceed to polish

### Incremental Delivery

1. Complete Setup + Foundational -> Foundation ready
2. Add User Story 1 -> Test independently -> Demo
3. Add Polish tasks as needed

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates when feature scope touches them
- Avoid vague tasks or cross-story dependencies that break independence
