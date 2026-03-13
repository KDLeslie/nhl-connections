# Tasks: Message Friends and View Chat History

**Input**: Design documents from `/specs/024-direct-messages/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`

**Tests**: Tests are REQUIRED. This feature needs contract tests for HTTP and realtime interfaces plus integration tests for the direct-message user journey and measurable timing targets.

**Organization**: Tasks are grouped by user story to keep the UC-24 direct-messaging flow independently implementable and testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: User story label for story-specific work only
- Every task includes an exact file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the planned backend/frontend workspace and feature-level scaffolding.

- [ ] T001 Create backend package manifest for direct-message services in `backend/package.json`
- [ ] T002 [P] Create frontend package manifest for direct-message UI in `frontend/package.json`
- [ ] T003 [P] Create backend TypeScript configuration in `backend/tsconfig.json`
- [ ] T004 [P] Create frontend TypeScript configuration in `frontend/tsconfig.json`
- [ ] T005 Create shared environment example for session, SQLite, realtime, moderation, and rate-limit settings in `.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the core infrastructure that every UC-24 implementation task depends on.

**CRITICAL**: No user story work should start until this phase is complete.

- [ ] T006 Create SQLite migration for direct-message threads, messages, idempotency, rate-limit, moderation-audit, and retention metadata tables in `backend/src/social/persistence/migrations/024_direct_messages.sql`
- [ ] T007 [P] Create backend direct-message route registration scaffold with source-file purpose comment in `backend/src/api/directMessages/index.ts`
- [ ] T008 [P] Create authenticated role and friendship access guard with function documentation in `backend/src/auth/directMessageAccessGuard.ts`
- [ ] T009 [P] Create realtime channel scaffold for direct-message subscriptions with source-file purpose comment in `backend/src/realtime/directMessages/directMessageChannel.ts`
- [ ] T010 Create shared direct-message error presenter for 400/403/409/429/503 responses with function documentation in `backend/src/api/directMessages/directMessageErrorPresenter.ts`
- [ ] T011 Create UC/SC/AT traceability map for UC-24 in `specs/024-direct-messages/traceability.md`
- [ ] T012 Create SQLite versus Neo4j ownership verification notes for UC-24 in `specs/024-direct-messages/boundary-verification.md`

**Checkpoint**: Foundation ready for story implementation.

---

## Phase 3: User Story 1 - Send Direct Messages To Friends (Priority: P1) MVP

**Goal**: Let authenticated registered players load persistent friend threads, send moderated direct messages with deterministic duplicate suppression, receive realtime or offline delivery, and locally hide a thread without affecting the other participant.

**Independent Test**: Two registered friends can load a thread, send a valid message, observe realtime and offline delivery, hit validation/moderation/rate-limit/duplicate paths without partial writes, measure thread-load and delivery thresholds, retain and expire history correctly, and hide then reopen a local thread view.

### Tests for User Story 1 (REQUIRED)

- [ ] T013 [P] [US1] Add HTTP contract test for thread retrieval and local hide flows in `backend/tests/contract/directMessages/directMessageThread.contract.test.ts`
- [ ] T014 [P] [US1] Add HTTP contract test for send success, validation failure, duplicate `409`, and rate-limit `429` flows in `backend/tests/contract/directMessages/directMessageSend.contract.test.ts`
- [ ] T015 [P] [US1] Add HTTP contract test for moderation-audit retrieval in `backend/tests/contract/directMessages/directMessageModeration.contract.test.ts`
- [ ] T016 [P] [US1] Add realtime contract test for online delivery and duplicate-event suppression in `backend/tests/contract/directMessages/directMessageRealtime.contract.test.ts`
- [ ] T017 [P] [US1] Add backend integration test for online/offline send, retry-safe storage failure, and history-unavailable behavior in `backend/tests/integration/directMessages/directMessageFlow.integration.test.ts`
- [ ] T018 [P] [US1] Add backend integration test for retention expiry and earlier-removal paths in `backend/tests/integration/directMessages/directMessageRetention.integration.test.ts`
- [ ] T019 [P] [US1] Add backend timing test for SC-001, SC-002, and SC-003 thresholds in `backend/tests/integration/directMessages/directMessagePerformance.integration.test.ts`
- [ ] T020 [P] [US1] Add frontend integration test for thread load, local hide, reopen, and blocked-recipient messaging in `frontend/tests/integration/directMessages/directMessageThread.integration.test.ts`
- [ ] T021 [P] [US1] Add component test for the thread list item in `frontend/src/components/directMessages/DirectMessageThreadListItem/DirectMessageThreadListItem.test.tsx`
- [ ] T022 [P] [US1] Add component test for the composer in `frontend/src/components/directMessages/DirectMessageComposer/DirectMessageComposer.test.tsx`
- [ ] T023 [P] [US1] Add component test for the thread panel in `frontend/src/components/directMessages/DirectMessageThreadPanel/DirectMessageThreadPanel.test.tsx`

### Implementation for User Story 1

- [ ] T024 [P] [US1] Create direct-message thread model with source-file purpose comment in `backend/src/social/models/DirectMessageThread.ts`
- [ ] T025 [P] [US1] Create direct-message model with `clientMessageId` support and source-file purpose comment in `backend/src/social/models/DirectMessage.ts`
- [ ] T026 [P] [US1] Create send idempotency model with source-file purpose comment in `backend/src/social/models/SendIdempotencyRecord.ts`
- [ ] T027 [P] [US1] Create message rate-limit model with source-file purpose comment in `backend/src/social/models/MessageRateLimitState.ts`
- [ ] T028 [P] [US1] Create moderation review event model with source-file purpose comment in `backend/src/social/models/ModerationReviewEvent.ts`
- [ ] T029 [P] [US1] Create direct-message retention policy model with source-file purpose comment in `backend/src/social/models/DirectMessageRetentionPolicy.ts`
- [ ] T030 [P] [US1] Create direct-message repository for thread, message, visibility, and retention persistence with function documentation in `backend/src/social/repositories/directMessageRepository.ts`
- [ ] T031 [P] [US1] Create send-idempotency repository for duplicate suppression with function documentation in `backend/src/social/repositories/sendIdempotencyRepository.ts`
- [ ] T032 [P] [US1] Create moderation-audit repository for blocked-send review data with function documentation in `backend/src/social/repositories/directMessageModerationRepository.ts`
- [ ] T033 [P] [US1] Create rate-limit policy service for direct-message abuse controls with function documentation in `backend/src/services/directMessages/directMessageRateLimitService.ts`
- [ ] T034 [P] [US1] Create retention and earlier-removal service with function documentation in `backend/src/services/directMessages/directMessageRetentionService.ts`
- [ ] T035 [US1] Implement direct-message permission service for authenticated confirmed-friend access with source-file purpose comment and function documentation in `backend/src/services/directMessages/directMessagePermissionService.ts`
- [ ] T036 [US1] Implement direct-message application service for thread load, send, dedupe, local hide, reopen, and retention-aware retrieval with source-file purpose comment and function documentation in `backend/src/services/directMessages/directMessageService.ts`
- [ ] T037 [US1] Implement moderation-audit service for blocked-send recording and admin retrieval with source-file purpose comment and function documentation in `backend/src/services/directMessages/directMessageModerationService.ts`
- [ ] T038 [US1] Implement realtime broadcaster for online delivery, pending state, and hidden-thread events with source-file purpose comment and function documentation in `backend/src/realtime/directMessages/directMessageBroadcaster.ts`
- [ ] T039 [US1] Implement HTTP controller for thread load, send, local hide, and moderation audit endpoints with source-file purpose comment and function documentation in `backend/src/api/directMessages/directMessageController.ts`
- [ ] T040 [P] [US1] Implement frontend API client for thread, send, hide, duplicate, and rate-limit responses with source-file purpose comment in `frontend/src/services/directMessages/directMessageClient.ts`
- [ ] T041 [P] [US1] Implement friend thread list item component with source-file purpose comment in `frontend/src/components/directMessages/DirectMessageThreadListItem/DirectMessageThreadListItem.tsx`
- [ ] T042 [P] [US1] Implement direct-message composer component with source-file purpose comment in `frontend/src/components/directMessages/DirectMessageComposer/DirectMessageComposer.tsx`
- [ ] T043 [P] [US1] Implement direct-message thread panel component with source-file purpose comment in `frontend/src/components/directMessages/DirectMessageThreadPanel/DirectMessageThreadPanel.tsx`
- [ ] T044 [US1] Implement direct-message page composition and local-hide/reopen flow with source-file purpose comment in `frontend/src/pages/FriendsDirectMessagesPage.tsx`
- [ ] T045 [US1] Wire realtime subscription handling and offline pending state updates with source-file purpose comment in `frontend/src/services/directMessages/directMessageRealtimeClient.ts`
- [ ] T046 [US1] Record SC-001, SC-002, and SC-003 timing evidence in `specs/024-direct-messages/performance-report.md`

**Checkpoint**: User Story 1 is fully functional and independently testable.

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Finish documentation, CI, and UI review artifacts that cut across the story.

- [ ] T047 [P] Add Storybook story for the thread list item component in `frontend/src/components/directMessages/DirectMessageThreadListItem/DirectMessageThreadListItem.stories.tsx`
- [ ] T048 [P] Add Storybook story for the composer component in `frontend/src/components/directMessages/DirectMessageComposer/DirectMessageComposer.stories.tsx`
- [ ] T049 [P] Add Storybook story for the thread panel component in `frontend/src/components/directMessages/DirectMessageThreadPanel/DirectMessageThreadPanel.stories.tsx`
- [ ] T050 Add CI workflow for UC-24 contract, integration, component, and timing suites in `.github/workflows/direct-messages.yml`
- [ ] T051 Add quickstart verification notes for duplicate-send, rate-limit, moderation-audit, retention, and timing evidence in `specs/024-direct-messages/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks all story work
- **Phase 3 (US1)**: Depends on Phase 2
- **Phase 4 (Polish)**: Depends on Phase 3

### User Story Dependencies

- **US1 (P1)**: Starts after Foundational and has no dependency on any other story

### Within User Story 1

- Contract, integration, component, and timing tests must be written before implementation tasks they validate
- Models and repositories precede services
- Services precede controllers, realtime integration, and frontend consumers
- Frontend composition follows backend contract and service completion

### Parallel Opportunities

- Setup tasks `T002` to `T004` can run in parallel
- Foundational tasks `T007` to `T009` can run in parallel
- US1 test tasks `T013` to `T023` can run in parallel
- US1 model and repository tasks `T024` to `T034` can run in parallel where file boundaries do not overlap
- Frontend component tasks `T041` to `T043` can run in parallel
- Polish tasks `T047` to `T049` can run in parallel

---

## Parallel Example: User Story 1

```text
T013 Contract test for thread retrieval and local hide in backend/tests/contract/directMessages/directMessageThread.contract.test.ts
T014 Contract test for send success, duplicate 409, and rate-limit 429 in backend/tests/contract/directMessages/directMessageSend.contract.test.ts
T015 Contract test for moderation-audit retrieval in backend/tests/contract/directMessages/directMessageModeration.contract.test.ts
T016 Realtime contract test for delivery and duplicate-event suppression in backend/tests/contract/directMessages/directMessageRealtime.contract.test.ts
T017 Backend integration test for online/offline send and retry-safe failure behavior in backend/tests/integration/directMessages/directMessageFlow.integration.test.ts
T018 Backend integration test for retention expiry and earlier-removal paths in backend/tests/integration/directMessages/directMessageRetention.integration.test.ts
T019 Backend timing test for SC-001, SC-002, and SC-003 thresholds in backend/tests/integration/directMessages/directMessagePerformance.integration.test.ts
T020 Frontend integration test for thread load, local hide, reopen, and blocked-recipient behavior in frontend/tests/integration/directMessages/directMessageThread.integration.test.ts
```

```text
T024 Create direct-message thread model in backend/src/social/models/DirectMessageThread.ts
T025 Create direct-message model in backend/src/social/models/DirectMessage.ts
T026 Create send idempotency model in backend/src/social/models/SendIdempotencyRecord.ts
T027 Create rate-limit model in backend/src/social/models/MessageRateLimitState.ts
T028 Create moderation review event model in backend/src/social/models/ModerationReviewEvent.ts
T029 Create direct-message retention policy model in backend/src/social/models/DirectMessageRetentionPolicy.ts
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1
2. Complete Phase 2
3. Complete Phase 3 for US1
4. Validate UC-24 with contract tests, integration tests, component tests, and timing evidence

### Incremental Delivery

1. Setup and foundational work establish the backend/frontend workspace, persistence, auth guard, realtime scaffold, traceability map, and data-boundary verification
2. US1 delivers the full direct-message feature as the MVP
3. Polish adds Storybook coverage, CI enforcement, and final documentation/evidence

### Team Parallel Strategy

1. One developer handles backend persistence and service tasks (`T024` to `T039`)
2. One developer handles frontend client and UI tasks (`T040` to `T045`)
3. One developer handles test, CI, and evidence tasks (`T013` to `T023`, `T046` to `T051`)

---

## Notes

- All tasks follow the required checkbox, ID, story-label, and file-path format
- Tests are intentionally included because `CR-005` requires contract and integration coverage
- Task paths follow the `backend/` and `frontend/` structure declared in `plan.md`
- Frontend component folder discipline is satisfied through component code, component tests, and Storybook tasks for each changed component subfolder
- Source-file purpose comments and non-trivial function documentation are explicitly required in source-file creation and implementation tasks
- UC/SC/AT traceability is explicitly captured in `specs/024-direct-messages/traceability.md`
