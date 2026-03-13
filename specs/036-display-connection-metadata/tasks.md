# Tasks: Display Connection Metadata (UC-36)

**Input**: Design documents from `/specs/036-display-connection-metadata/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for the live metadata event and history/additional-context interfaces.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `tests/`
- Backend MVC split: `backend/src/api/`, `backend/src/services/`, `backend/src/models/`, `backend/src/realtime/`
- Frontend gameplay UI: `frontend/src/components/gameplay/ConnectionMetadata/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the feature scaffolding and traceability points needed by all stories

- [ ] T001 Create backend feature entry files for metadata display in `backend/src/api/connectionMetadataHistoryApi.js`, `backend/src/api/connectionMetadataContextsApi.js`, `backend/src/services/connectionMetadataService.js`, `backend/src/services/connectionMetadataRepository.js`, `backend/src/services/connectionMetadataAccessService.js`, `backend/src/models/connectionMetadataModels.js`, `backend/src/models/connectionMetadataContextModels.js`, and `backend/src/realtime/connectionMetadataChannel.js`
- [ ] T002 Create frontend feature entry files in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx`, `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.test.tsx`, `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.stories.tsx`, `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.tsx`, and `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.test.tsx`
- [ ] T003 [P] Create frontend component barrel export and shared component scaffolding in `frontend/src/components/gameplay/ConnectionMetadata/index.ts`
- [ ] T004 [P] Create test file scaffolding for contract and integration coverage in `tests/contract/` and `tests/integration/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core metadata-display infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create `AcceptedConnectionMetadataSnapshot`, `LiveAcceptedMetadataResult`, and `MatchHistoryMetadataEntry` models in `backend/src/models/connectionMetadataModels.js`
- [ ] T006 [P] Create `AlternateEvidenceContext` and `MetadataReviewFlag` models in `backend/src/models/connectionMetadataContextModels.js`
- [ ] T007 [P] Implement metadata snapshot persistence and lookup helpers in `backend/src/services/connectionMetadataRepository.js`
- [ ] T008 [P] Implement match-participant authorization helpers for live/history metadata access in `backend/src/services/connectionMetadataAccessService.js`
- [ ] T009 Implement server-authoritative metadata orchestration service in `backend/src/services/connectionMetadataService.js`
- [ ] T010 [P] Implement realtime metadata broadcaster plumbing in `backend/src/realtime/connectionMetadataChannel.js`
- [ ] T011 [P] Define frontend metadata payload types and adapters in `frontend/src/services/connectionMetadataClient.ts`
- [ ] T012 Wire traceability comments from FRs to backend/frontend entry points in `backend/src/services/connectionMetadataService.js` and `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Show Why a Connection Was Accepted (Priority: P1) 🎯 MVP

**Goal**: Show primary team, season, and game-type metadata in the accepted live turn result and persist the same snapshot for history replay.

**Independent Test**: Complete a turn with a valid accepted connection that has complete metadata and verify the live result shows the primary metadata to all active participants while the identical snapshot is stored for history.

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T013 [P] [US1] Add contract test for the live accepted metadata event in `tests/contract/test_connection_metadata_live_event.js`
- [ ] T014 [P] [US1] Add contract test for history metadata retrieval in `tests/contract/test_connection_metadata_history_api.js`
- [ ] T015 [P] [US1] Add integration test for accepted metadata display and persistence in `tests/integration/test_connection_metadata_primary_flow.js`

### Implementation for User Story 1

- [ ] T016 [P] [US1] Implement primary metadata snapshot creation in `backend/src/services/connectionMetadataService.js`
- [ ] T017 [US1] Implement live accepted metadata event publishing in `backend/src/realtime/connectionMetadataChannel.js`
- [ ] T018 [US1] Implement history metadata retrieval endpoint in `backend/src/api/connectionMetadataHistoryApi.js`
- [ ] T019 [P] [US1] Implement frontend live metadata display component in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx`
- [ ] T020 [P] [US1] Add component tests for primary metadata rendering in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.test.tsx`
- [ ] T021 [US1] Connect live metadata subscription and history fetch client in `frontend/src/services/connectionMetadataClient.ts`
- [ ] T022 [US1] Add Storybook story for primary metadata display in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.stories.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Inspect Other Valid Contexts (Priority: P2)

**Goal**: Allow players to review additional valid team-season-game-type contexts without changing the accepted primary context.

**Independent Test**: Accept a connection with multiple valid contexts, verify one primary context appears in the live result, then retrieve the additional valid contexts and confirm the accepted outcome remains unchanged.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T023 [P] [US2] Add contract test for additional valid-context retrieval in `tests/contract/test_connection_metadata_contexts_api.js`
- [ ] T024 [P] [US2] Add integration test for alternate-context review in `tests/integration/test_connection_metadata_alternate_contexts.js`

### Implementation for User Story 2

- [ ] T025 [P] [US2] Implement alternate-context selection and ordering logic in `backend/src/services/connectionMetadataService.js`
- [ ] T026 [US2] Implement additional-context retrieval endpoint in `backend/src/api/connectionMetadataContextsApi.js`
- [ ] T027 [P] [US2] Implement frontend detail-view state for additional contexts in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx`
- [ ] T028 [P] [US2] Add component tests for alternate-context review and empty-result behavior in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.test.tsx`
- [ ] T029 [US2] Extend Storybook coverage for primary-versus-alternate context review in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.stories.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Receive Honest Feedback When Metadata Is Incomplete (Priority: P3)

**Goal**: Preserve accepted outcomes when metadata is incomplete while surfacing a transparency notice and recording a review flag.

**Independent Test**: Accept a connection whose selected primary evidence record is missing required metadata, then verify the live result remains accepted, identifies the missing fields, and records a review flag without fabricated values.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T030 [P] [US3] Add contract test for incomplete-metadata live and history payloads in `tests/contract/test_connection_metadata_incomplete_payloads.js`
- [ ] T031 [P] [US3] Add integration test for incomplete-metadata transparency behavior in `tests/integration/test_connection_metadata_incomplete_flow.js`

### Implementation for User Story 3

- [ ] T032 [US3] Persist review-flag records and transparency notice text in `backend/src/services/connectionMetadataRepository.js`
- [ ] T033 [P] [US3] Implement missing-field detection and review-flag creation in `backend/src/services/connectionMetadataService.js`
- [ ] T034 [P] [US3] Implement frontend transparency-notice rendering for incomplete metadata in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx`
- [ ] T035 [P] [US3] Add component tests for incomplete metadata, missing-field labels, non-fabrication behavior, and player-safe transparency notice wording in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.test.tsx`
- [ ] T036 [US3] Extend Storybook coverage for incomplete metadata states in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.stories.tsx`

**Checkpoint**: User Stories 1, 2, and 3 should now be independently functional

---

## Phase 6: User Story 4 - Review the Same Metadata Later (Priority: P4)

**Goal**: Replay the same primary metadata snapshot during reconnect/history review, including post-match participant access.

**Independent Test**: After an accepted connection and later turns or reconnect, open history for the accepted move and verify the same primary metadata snapshot and transparency state are returned to authorized match participants.

### Tests for User Story 4 (REQUIRED) ⚠️

- [ ] T037 [P] [US4] Add contract test for post-match history access rules in `tests/contract/test_connection_metadata_history_access.js`
- [ ] T038 [P] [US4] Add integration test for reconnect/history snapshot consistency in `tests/integration/test_connection_metadata_history_consistency.js`

### Implementation for User Story 4

- [ ] T039 [P] [US4] Implement reconnect/history snapshot replay logic in `backend/src/services/connectionMetadataService.js`
- [ ] T040 [US4] Enforce authorized participant and admin review access rules in `backend/src/services/connectionMetadataAccessService.js`
- [ ] T041 [P] [US4] Implement frontend history-view rendering for stored connection metadata in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.tsx`
- [ ] T042 [P] [US4] Add component tests for history replay and post-match access in `frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.test.tsx`
- [ ] T043 [US4] Connect history-view client usage in `frontend/src/services/connectionMetadataClient.ts`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T044 [P] Verify unchanged SQLite and Neo4j ownership boundaries in `backend/src/services/connectionMetadataService.js` and `backend/src/models/connectionMetadataModels.js`
- [ ] T045 [P] Add backend integration coverage for latency-timing hooks in `tests/integration/test_connection_metadata_latency.js`
- [ ] T046 Update quickstart traceability references and verification notes in `specs/036-display-connection-metadata/quickstart.md`
- [ ] T047 [P] Add documentation comments and file headers for new backend/frontend files in `backend/src/` and `frontend/src/components/gameplay/ConnectionMetadata/`
- [ ] T048 Run the UC-36 quickstart validation steps from `specs/036-display-connection-metadata/quickstart.md`

---

## Phase 8: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T049 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion
- **User Stories 2 and 3 (Phases 4-5)**: Depend on User Story 1 completion and can proceed in parallel after it
- **User Story 4 (Phase 6)**: Depends on User Story 1 completion and should follow User Stories 2 and 3 when their replayed outputs are needed
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Depends on User Story 1’s primary metadata snapshot and live-display pipeline
- **User Story 3 (P3)**: Depends on User Story 1’s primary metadata snapshot and live-display pipeline
- **User Story 4 (P4)**: Depends on User Story 1’s snapshot persistence and integrates with User Stories 2 and 3 for alternate-context and incomplete-metadata replay

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Models and persistence helpers before service orchestration
- Services before endpoints and realtime publishing
- Backend contracts before frontend integration
- Story complete before moving to the next priority if following MVP order

### Parallel Opportunities

- T003 and T004 can run in parallel during Setup
- T005 through T008 can run in parallel within Foundational once file scaffolding exists
- Contract and integration tests within a story can run in parallel
- Frontend component implementation and backend endpoint work can run in parallel once shared service contracts are stable
- US2 and US3 can proceed in parallel after US1 is complete

---

## Parallel Example: User Story 1

```bash
# Launch User Story 1 tests together:
Task: "Add contract test for the live accepted metadata event in tests/contract/test_connection_metadata_live_event.js"
Task: "Add contract test for history metadata retrieval in tests/contract/test_connection_metadata_history_api.js"
Task: "Add integration test for accepted metadata display and persistence in tests/integration/test_connection_metadata_primary_flow.js"

# Launch User Story 1 UI/backend tasks together after service contracts are stable:
Task: "Implement live accepted metadata event publishing in backend/src/realtime/connectionMetadataChannel.js"
Task: "Implement frontend live metadata display component in frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx"
Task: "Add Storybook story for primary metadata display in frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.stories.tsx"
```

## Parallel Example: User Story 2

```bash
# Launch User Story 2 tests together:
Task: "Add contract test for additional valid-context retrieval in tests/contract/test_connection_metadata_contexts_api.js"
Task: "Add integration test for alternate-context review in tests/integration/test_connection_metadata_alternate_contexts.js"

# Launch User Story 2 implementation work together:
Task: "Implement additional-context retrieval endpoint in backend/src/api/connectionMetadataContextsApi.js"
Task: "Implement frontend detail-view state for additional contexts in frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx"
```

## Parallel Example: User Story 3

```bash
# Launch User Story 3 tests together:
Task: "Add contract test for incomplete-metadata live and history payloads in tests/contract/test_connection_metadata_incomplete_payloads.js"
Task: "Add integration test for incomplete-metadata transparency behavior in tests/integration/test_connection_metadata_incomplete_flow.js"

# Launch User Story 3 implementation work together:
Task: "Persist review-flag records and transparency notice text in backend/src/services/connectionMetadataRepository.js"
Task: "Implement frontend transparency-notice rendering for incomplete metadata in frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadata.tsx"
```

## Parallel Example: User Story 4

```bash
# Launch User Story 4 tests together:
Task: "Add contract test for post-match history access rules in tests/contract/test_connection_metadata_history_access.js"
Task: "Add integration test for reconnect/history snapshot consistency in tests/integration/test_connection_metadata_history_consistency.js"

# Launch User Story 4 implementation work together:
Task: "Enforce authorized participant and admin review access rules in backend/src/services/connectionMetadataAccessService.js"
Task: "Implement frontend history-view rendering for stored connection metadata in frontend/src/components/gameplay/ConnectionMetadata/ConnectionMetadataHistory.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Run the US1 contract and integration tests independently
5. Demo the live accepted metadata flow and stored history snapshot

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → MVP ready
3. Add User Story 2 → Test independently → Alternate-context review ready
4. Add User Story 3 → Test independently → Incomplete-metadata transparency ready
5. Add User Story 4 → Test independently → Historical replay consistency ready

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. After User Story 1 is stable:
   - Developer A: User Story 2
   - Developer B: User Story 3
   - Developer C: User Story 4
3. Rejoin for Polish tasks and quickstart validation

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Contract and integration tests are included because the plan and constitution require them
- Include RBAC/auth checks, server-authoritative realtime behavior, and traceability updates in implementation work where the feature touches them
- Stop at each checkpoint to validate the story independently before proceeding
