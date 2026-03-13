# Tasks: Communicate with Players in Lobby

**Input**: Design documents from `/specs/023-lobby-chat/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests are REQUIRED. UC-23 includes contract tests for HTTP/WebSocket changes and integration tests for the lobby chat user story.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the planned web-app structure and shared feature scaffolding

- [ ] T001 Create the backend lobby API entrypoint in `backend/src/api/lobby/index.ts`
- [ ] T002 [P] Create the backend lobby realtime entrypoint in `backend/src/realtime/lobby/index.ts`
- [ ] T003 [P] Create the backend chat test harness in `backend/tests/setup/chatTestHarness.ts`
- [ ] T004 [P] Create the frontend lobby chat service barrel in `frontend/src/services/lobbyChat/index.ts`
- [ ] T005 [P] Create the frontend lobby chat component barrel in `frontend/src/components/lobby-chat/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before the user story can be implemented

**Critical**: No user story work should begin until this phase is complete

- [ ] T006 Implement the authenticated lobby-participant guard for `guest_user`, `registered_user`, and `admin` in `backend/src/auth/requireLobbyParticipant.ts`
- [ ] T007 [P] Implement shared structured chat error builders in `backend/src/api/errors/chatErrorResponse.ts`
- [ ] T008 [P] Implement session-domain chat policy and permission types in `backend/src/lobby/chat/chatPolicy.ts`
- [ ] T009 [P] Implement per-participant rate-limit state and cooldown helpers in `backend/src/lobby/chat/chatRateLimiter.ts`
- [ ] T010 [P] Implement idempotent `clientMessageId` dedupe helpers in `backend/src/lobby/chat/chatIdempotencyStore.ts`
- [ ] T011 Implement the SQLite/Neo4j no-write boundary verification record in `specs/023-lobby-chat/data-boundary-check.md`
- [ ] T012 Implement UC-23 CI checks for lint, contract tests, and integration tests in `.github/workflows/ci.yml`
- [ ] T013 Implement UC/SC/AT traceability mapping for UC-23 in `specs/023-lobby-chat/traceability.md`

**Checkpoint**: Foundation ready. User story implementation can begin.

---

## Phase 3: User Story 1 - Lobby participants exchange real-time messages (Priority: P1)

**Goal**: Deliver real-time lobby chat with validation, moderation, history loading, lock-on-match-start behavior, reconnect resend handling, duplicate suppression, and measurable non-functional outcomes.

**Independent Test**: Two lobby participants can exchange valid messages, trigger validation/moderation/rate-limit failures, recover from a reconnect send, load the recent 50-message history, and observe locked read-only chat at match start without relying on any other feature.

### Tests for User Story 1 (REQUIRED)

- [ ] T014 [P] [US1] Add HTTP contract tests for history, send, duplicate suppression, and rate limiting in `backend/tests/contract/lobbyChatHttp.contract.test.ts`
- [ ] T015 [P] [US1] Add WebSocket contract tests for realtime delivery, structured errors, and locked-state events in `backend/tests/contract/lobbyChatWs.contract.test.ts`
- [ ] T016 [P] [US1] Add backend integration tests for moderation, reconnect resend, permission-state, and history failure behavior in `backend/tests/integration/lobbyChat.integration.test.ts`
- [ ] T017 [P] [US1] Add frontend integration tests for composer, history, and locked-state rendering in `frontend/tests/integration/lobbyChatPanel.integration.test.tsx`
- [ ] T018 [P] [US1] Add the component-local composer test in `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.test.tsx`
- [ ] T019 [P] [US1] Add the component-local history test in `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.test.tsx`
- [ ] T020 [P] [US1] Add the component-local panel test in `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.test.tsx`
- [ ] T021 [P] [US1] Add delivery latency and ordering threshold checks for SC-001 and SC-002 in `backend/tests/integration/lobbyChatDelivery.performance.test.ts`
- [ ] T022 [P] [US1] Add late-join history latency checks for SC-004 in `backend/tests/integration/lobbyChatHistory.performance.test.ts`
- [ ] T023 [P] [US1] Add the first-send usability validation checklist for SC-005 in `specs/023-lobby-chat/usability-check.md`

### Implementation for User Story 1

- [ ] T024 [P] [US1] Implement lobby chat domain types for messages, history, retries, and participation state in `backend/src/lobby/chat/chatTypes.ts`
- [ ] T025 [P] [US1] Implement lobby chat history service with 50-message session retention rules in `backend/src/lobby/chat/chatHistoryService.ts`
- [ ] T026 [P] [US1] Implement lobby chat moderation and validation service in `backend/src/lobby/chat/chatModerationService.ts`
- [ ] T027 [P] [US1] Implement moderation audit retention rules for FR-005c in `backend/src/lobby/chat/chatModerationAuditStore.ts`
- [ ] T028 [US1] Implement lobby chat send service with rate limiting, dedupe, and reconnect queue handling in `backend/src/lobby/chat/chatSendService.ts`
- [ ] T029 [US1] Implement HTTP handlers for `GET/POST /lobbies/{lobbyId}/chat/messages` in `backend/src/api/lobby/lobbyChatController.ts`
- [ ] T030 [US1] Implement WebSocket handlers for `lobby.chat.send` and `lobby.chat.request_history` in `backend/src/realtime/lobby/lobbyChatSocket.ts`
- [ ] T031 [P] [US1] Implement client-side lobby chat API and socket service in `frontend/src/services/lobbyChat/lobbyChatClient.ts`
- [ ] T032 [P] [US1] Implement the message composer component with validation, cooldown, and blocked-state messaging in `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.tsx`
- [ ] T033 [P] [US1] Implement the message history and read-only lock-state view in `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.tsx`
- [ ] T034 [US1] Implement the integrated lobby chat panel with history bootstrap and reconnect resend UX in `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.tsx`
- [ ] T035 [US1] Wire the lobby chat panel into the lobby page in `frontend/src/pages/LobbyPage.tsx`
- [ ] T036 [US1] Implement operational diagnostics and metrics capture for moderation blocks, rate limits, resend failures, and latency samples in `backend/src/lobby/chat/chatMetrics.ts`

**Checkpoint**: User Story 1 should be fully functional and independently testable.

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Final documentation, Storybook, CI evidence, and end-to-end validation work that spans the feature

- [ ] T037 [P] Add the composer Storybook file in `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.stories.tsx`
- [ ] T038 [P] Add the history Storybook file in `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.stories.tsx`
- [ ] T039 [P] Add the panel Storybook file in `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.stories.tsx`
- [ ] T040 [P] Add source-file purpose comments and function-level documentation in `backend/src/lobby/chat/chatSendService.ts`
- [ ] T041 [P] Add source-file purpose comments and function-level documentation in `backend/src/lobby/chat/chatModerationService.ts`
- [ ] T042 [P] Add source-file purpose comments and component-level documentation in `frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.tsx`
- [ ] T043 [P] Add source-file purpose comments and component-level documentation in `frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.tsx`
- [ ] T044 [P] Add source-file purpose comments and component-level documentation in `frontend/src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel.tsx`
- [ ] T045 Record UC-23 CI merge evidence for contract, integration, and lint checks in `specs/023-lobby-chat/ci-checklist.md`
- [ ] T046 Run the UC-23 quickstart validation flow and record results in `specs/023-lobby-chat/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup**: No dependencies. Can start immediately.
- **Phase 2: Foundational**: Depends on Phase 1. Blocks all user story work.
- **Phase 3: User Story 1**: Depends on Phase 2 completion.
- **Phase 4: Polish**: Depends on User Story 1 completion.

### User Story Dependencies

- **US1 (P1)**: Starts after Foundational and has no dependency on any other user story.

### Within User Story 1

- Contract, integration, component, and measurement tests should be written before implementation and should fail first.
- Domain types and core services should precede controllers, socket handlers, and UI integration.
- Backend send/history behavior should exist before frontend panel wiring.

### Dependency Graph

- `Phase 1 -> Phase 2 -> US1 -> Phase 4`

### Parallel Opportunities

- Setup tasks `T002`, `T003`, `T004`, and `T005` can run in parallel after `T001`.
- Foundational tasks `T007`, `T008`, `T009`, and `T010` can run in parallel after `T006`.
- US1 tests `T014` through `T023` can run in parallel.
- US1 implementation tasks `T024`, `T025`, `T026`, `T027`, `T031`, `T032`, and `T033` can run in parallel where dependencies allow.
- Polish tasks `T037` through `T044` can run in parallel.

---

## Parallel Example: User Story 1

```text
Task: "T014 [US1] Add HTTP contract tests in backend/tests/contract/lobbyChatHttp.contract.test.ts"
Task: "T015 [US1] Add WebSocket contract tests in backend/tests/contract/lobbyChatWs.contract.test.ts"
Task: "T016 [US1] Add backend integration tests in backend/tests/integration/lobbyChat.integration.test.ts"
Task: "T017 [US1] Add frontend integration tests in frontend/tests/integration/lobbyChatPanel.integration.test.tsx"
Task: "T021 [US1] Add delivery latency and ordering checks in backend/tests/integration/lobbyChatDelivery.performance.test.ts"
Task: "T022 [US1] Add history latency checks in backend/tests/integration/lobbyChatHistory.performance.test.ts"
```

```text
Task: "T024 [US1] Implement chat domain types in backend/src/lobby/chat/chatTypes.ts"
Task: "T025 [US1] Implement chat history service in backend/src/lobby/chat/chatHistoryService.ts"
Task: "T026 [US1] Implement moderation and validation service in backend/src/lobby/chat/chatModerationService.ts"
Task: "T031 [US1] Implement client-side chat service in frontend/src/services/lobbyChat/lobbyChatClient.ts"
Task: "T032 [US1] Implement the composer component in frontend/src/components/lobby-chat/LobbyChatComposer/LobbyChatComposer.tsx"
Task: "T033 [US1] Implement the history component in frontend/src/components/lobby-chat/LobbyChatHistory/LobbyChatHistory.tsx"
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1.
4. Validate the independent test and SC threshold checks for User Story 1.

### Incremental Delivery

1. Finish Setup and Foundational to establish auth, error handling, rate limiting, dedupe, CI, and data-boundary verification.
2. Deliver User Story 1 as the full UC-23 MVP because the feature is scoped to a single user story.
3. Finish Polish tasks for Storybook, documentation, CI evidence, and quickstart verification before merge.

### Notes

- All tasks follow the required checklist format with IDs, optional `[P]`, `[US1]` labels where applicable, and explicit file paths.
- Tests are included because the constitution and task template make integration and contract coverage mandatory for changed interfaces.
- Frontend component tasks now align with the constitution requirement that component folders include component code, tests, and Storybook files.
