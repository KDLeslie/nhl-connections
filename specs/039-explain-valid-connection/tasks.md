# Tasks: Explain Why a Connection Is Valid (UC-39)

**Input**: Design documents from `/specs/039-explain-valid-connection/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for the live explanation event and history/supporting-record interfaces.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `tests/`
- Backend MVC split: `backend/src/api/`, `backend/src/services/`, `backend/src/models/`, `backend/src/realtime/`, `backend/src/validation/`
- Frontend gameplay UI: `frontend/src/components/gameplay/ConnectionExplanation/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the feature scaffolding and traceability points needed by all stories

- [X] T001 Create backend feature entry files for connection explanations in `backend/src/api/connectionExplanationHistoryApi.js`, `backend/src/api/connectionExplanationSupportingRecordsApi.js`, `backend/src/services/connectionExplanationService.js`, `backend/src/services/connectionExplanationRepository.js`, `backend/src/services/connectionExplanationAccessService.js`, `backend/src/models/connectionExplanationModels.js`, `backend/src/models/connectionExplanationViewModels.js`, and `backend/src/realtime/connectionExplanationChannel.js`
- [X] T002 Create frontend feature entry files in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx`, `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx`, `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.stories.tsx`, `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.tsx`, and `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.test.tsx`
- [X] T003 [P] Create frontend component barrel export and shared client scaffolding in `frontend/src/components/gameplay/ConnectionExplanation/index.ts` and `frontend/src/services/connectionExplanationClient.ts`
- [X] T004 [P] Create contract and integration test scaffolding for UC-39 in `tests/contract/` and `tests/integration/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core explanation infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T005 Create `AcceptedConnectionExplanationSnapshot`, `SupportingEvidenceRecord`, and `LiveAcceptedExplanationResult` models in `backend/src/models/connectionExplanationModels.js`
- [X] T006 [P] Create `SupportingRecordView`, `ExplanationWarningRecord`, and `MatchHistoryExplanationEntry` models in `backend/src/models/connectionExplanationViewModels.js`
- [X] T007 [P] Implement explanation snapshot persistence, warning persistence, and supporting-record lookup helpers in `backend/src/services/connectionExplanationRepository.js`
- [X] T008 [P] Implement match-participant and admin access helpers for live/history/supporting-record explanation access in `backend/src/services/connectionExplanationAccessService.js`
- [X] T009 Implement server-authoritative explanation orchestration in `backend/src/services/connectionExplanationService.js`
- [X] T010 [P] Implement realtime accepted-explanation broadcast plumbing in `backend/src/realtime/connectionExplanationChannel.js`
- [X] T011 [P] Define frontend explanation payload types, adapters, and subscription helpers in `frontend/src/services/connectionExplanationClient.ts`
- [X] T012 Wire FR traceability comments from `specs/039-explain-valid-connection/spec.md` into `backend/src/services/connectionExplanationService.js` and `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Show a Clear Validity Explanation (Priority: P1) 🎯 MVP

**Goal**: Show the primary accepted explanation with shared team, season, and game type in the live turn result and persist the same explanation snapshot for history replay.

**Independent Test**: Submit a valid connection during an active match and verify the accepted result shows the explanation live, stores the same snapshot for history, and allows the match to proceed to the next turn.

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T013 [P] [US1] Add contract test for the live accepted explanation event in `tests/contract/test_connection_explanation_live_event.js`
- [X] T014 [P] [US1] Add contract test for historical explanation retrieval in `tests/contract/test_connection_explanation_history_api.js`
- [X] T015 [P] [US1] Add integration test for accepted explanation display, persistence, and next-turn progression in `tests/integration/test_connection_explanation_primary_flow.js`

### Implementation for User Story 1

- [X] T016 [P] [US1] Implement primary supporting-evidence retrieval and explanation snapshot creation in `backend/src/services/connectionExplanationService.js`
- [X] T017 [US1] Implement live accepted explanation event publishing in `backend/src/realtime/connectionExplanationChannel.js`
- [X] T018 [US1] Implement historical explanation retrieval endpoint in `backend/src/api/connectionExplanationHistoryApi.js`
- [X] T019 [P] [US1] Implement frontend live explanation display component in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx`
- [X] T020 [P] [US1] Add component tests for primary explanation rendering and accepted-result progression in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx`
- [X] T021 [US1] Connect live explanation subscription and history fetch client behavior in `frontend/src/services/connectionExplanationClient.ts`
- [X] T022 [US1] Add Storybook story for primary accepted explanation display in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.stories.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Show Rejection Feedback Instead of a Validity Explanation (Priority: P2)

**Goal**: Keep rejected submissions out of the accepted-explanation flow and surface clear invalid-submission feedback instead.

**Independent Test**: Submit an invalid connection and verify the result shows rejection feedback only, with no accepted explanation event, no accepted explanation history snapshot, and no change to accepted-match progression.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T023 [P] [US2] Add contract test ensuring rejected submissions never emit the accepted explanation interface in `tests/contract/test_connection_explanation_rejection_boundaries.js`
- [X] T024 [P] [US2] Add integration test for invalid-submission feedback separation in `tests/integration/test_connection_explanation_rejected_flow.js`

### Implementation for User Story 2

- [X] T025 [P] [US2] Implement rejection-path guards that suppress explanation snapshot creation and live explanation publication in `backend/src/services/connectionExplanationService.js`
- [X] T026 [US2] Implement invalid-result feedback state mapping that bypasses accepted-explanation history flows in `frontend/src/services/connectionExplanationClient.ts`
- [X] T027 [P] [US2] Implement frontend rejected-result rendering that excludes accepted explanation UI in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx`
- [X] T028 [P] [US2] Add component tests for invalid-result feedback and accepted-explanation suppression in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx`
- [X] T029 [US2] Extend Storybook coverage for rejected-submission states in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.stories.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Review Additional Supporting Records (Priority: P3)

**Goal**: Show one primary explanation by default and allow all active match participants to review additional supporting records without changing the accepted ruling.

**Independent Test**: Accept a connection with multiple valid supporting records, verify one primary explanation is shown in the live result, then retrieve the additional supporting records and confirm the accepted outcome remains unchanged.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T030 [P] [US3] Add contract test for additional supporting-record retrieval and empty-result behavior in `tests/contract/test_connection_explanation_supporting_records_api.js`
- [X] T031 [P] [US3] Add integration test for multi-record explanation review by active participants in `tests/integration/test_connection_explanation_supporting_records_flow.js`

### Implementation for User Story 3

- [X] T032 [P] [US3] Implement supporting-record selection, ordering, and empty-result handling in `backend/src/services/connectionExplanationService.js`
- [X] T033 [US3] Implement additional supporting-record retrieval endpoint in `backend/src/api/connectionExplanationSupportingRecordsApi.js`
- [X] T034 [P] [US3] Implement frontend supporting-record detail-view state in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx`
- [X] T035 [P] [US3] Add component tests for supporting-record review, participant visibility, and zero-additional-record behavior in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx`
- [X] T036 [US3] Extend Storybook coverage for primary-versus-additional supporting-record review in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.stories.tsx`

**Checkpoint**: At this point, User Stories 1, 2, and 3 should all work independently

---

## Phase 6: User Story 4 - Stay Transparent When Explanation Retrieval Fails (Priority: P4)

**Goal**: Preserve the accepted result when explanation retrieval fails or is incomplete, surface the correct transparency warning, and replay the same warning context later in history.

**Independent Test**: Accept a connection whose explanation retrieval fails or returns incomplete fields after validation, then verify the move remains accepted, the correct warning is shown live, the issue is recorded, and the same warning context is available in history.

### Tests for User Story 4 (REQUIRED) ⚠️

- [X] T037 [P] [US4] Add contract test for explanation warning payloads in live and history interfaces in `tests/contract/test_connection_explanation_warning_payloads.js`
- [X] T038 [P] [US4] Add integration test for post-validation explanation failure handling in `tests/integration/test_connection_explanation_warning_flow.js`

### Implementation for User Story 4

- [X] T039 [US4] Persist warning records and warning-history replay fields in `backend/src/services/connectionExplanationRepository.js`
- [X] T040 [P] [US4] Implement incomplete-versus-unavailable warning generation in `backend/src/services/connectionExplanationService.js`
- [X] T041 [P] [US4] Implement frontend transparency-warning rendering for accepted explanations in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx`
- [X] T042 [P] [US4] Add component tests for incomplete/unavailable warning messaging and non-blocking progression in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.test.tsx`
- [X] T043 [US4] Implement historical warning-context rendering in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.tsx`
- [X] T044 [P] [US4] Add component tests for historical warning replay in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.test.tsx`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T045 [P] Verify unchanged SQLite and Neo4j ownership boundaries in `backend/src/services/connectionExplanationService.js` and `backend/src/models/connectionExplanationModels.js`
- [X] T046 [P] Add latency integration coverage for live explanation and retrieval timing in `tests/integration/test_connection_explanation_latency.js`
- [X] T047 Update quickstart verification notes and traceability references in `specs/039-explain-valid-connection/quickstart.md`
- [X] T048 [P] Add file headers and function-level documentation for new backend/frontend files in `backend/src/` and `frontend/src/components/gameplay/ConnectionExplanation/`
- [X] T049 [P] Update Storybook states for primary, rejected, supporting-record, and warning scenarios in `frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.stories.tsx`
- [ ] T050 Run the UC-39 quickstart validation steps from `specs/039-explain-valid-connection/quickstart.md`

---

## Phase 8: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T051 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion
- **User Story 2 (Phase 4)**: Depends on User Story 1’s accepted explanation pipeline so rejection boundaries can be enforced against it
- **User Story 3 (Phase 5)**: Depends on User Story 1’s accepted explanation snapshot and live display pipeline
- **User Story 4 (Phase 6)**: Depends on User Story 1’s accepted explanation pipeline and can reuse shared review/history surfaces without requiring User Story 3 completion
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Depends on User Story 1’s accepted explanation interfaces so rejected-path exclusions can be validated
- **User Story 3 (P3)**: Depends on User Story 1’s accepted explanation snapshot persistence and live-display pipeline
- **User Story 4 (P4)**: Depends on User Story 1’s accepted explanation lifecycle; it may reuse shared history/review surfaces if User Story 3 is already complete, but remains independently deliverable after User Story 1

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
- User Story 3 and parts of User Story 4 can proceed in parallel after User Story 1 is complete and the accepted explanation snapshot contract is stable

---

## Parallel Example: User Story 1

```bash
# Launch User Story 1 tests together:
Task: "Add contract test for the live accepted explanation event in tests/contract/test_connection_explanation_live_event.js"
Task: "Add contract test for historical explanation retrieval in tests/contract/test_connection_explanation_history_api.js"
Task: "Add integration test for accepted explanation display, persistence, and next-turn progression in tests/integration/test_connection_explanation_primary_flow.js"

# Launch User Story 1 implementation work together after service contracts are stable:
Task: "Implement live accepted explanation event publishing in backend/src/realtime/connectionExplanationChannel.js"
Task: "Implement frontend live explanation display component in frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx"
Task: "Add Storybook story for primary accepted explanation display in frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.stories.tsx"
```

## Parallel Example: User Story 2

```bash
# Launch User Story 2 tests together:
Task: "Add contract test ensuring rejected submissions never emit the accepted explanation interface in tests/contract/test_connection_explanation_rejection_boundaries.js"
Task: "Add integration test for invalid-submission feedback separation in tests/integration/test_connection_explanation_rejected_flow.js"

# Launch User Story 2 implementation work together:
Task: "Implement rejection-path guards that suppress explanation snapshot creation and live explanation publication in backend/src/services/connectionExplanationService.js"
Task: "Implement frontend rejected-result rendering that excludes accepted explanation UI in frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx"
```

## Parallel Example: User Story 3

```bash
# Launch User Story 3 tests together:
Task: "Add contract test for additional supporting-record retrieval and empty-result behavior in tests/contract/test_connection_explanation_supporting_records_api.js"
Task: "Add integration test for multi-record explanation review by active participants in tests/integration/test_connection_explanation_supporting_records_flow.js"

# Launch User Story 3 implementation work together:
Task: "Implement additional supporting-record retrieval endpoint in backend/src/api/connectionExplanationSupportingRecordsApi.js"
Task: "Implement frontend supporting-record detail-view state in frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanation.tsx"
```

## Parallel Example: User Story 4

```bash
# Launch User Story 4 tests together:
Task: "Add contract test for explanation warning payloads in live and history interfaces in tests/contract/test_connection_explanation_warning_payloads.js"
Task: "Add integration test for post-validation explanation failure handling in tests/integration/test_connection_explanation_warning_flow.js"

# Launch User Story 4 implementation work together:
Task: "Implement incomplete-versus-unavailable warning generation in backend/src/services/connectionExplanationService.js"
Task: "Implement historical warning-context rendering in frontend/src/components/gameplay/ConnectionExplanation/ConnectionExplanationHistory.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Run the US1 contract and integration tests independently
5. Demo the live accepted explanation flow and stored history snapshot

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → MVP ready
3. Add User Story 2 → Test independently → Rejection boundary ready
4. Add User Story 3 → Test independently → Supporting-record review ready
5. Add User Story 4 → Test independently → Warning and history replay ready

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
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates (`UCs/`, `SCs/`, `ATs/`) when feature scope touches them
- Stop at any checkpoint to validate a story independently
- Avoid vague tasks, same-file conflicts, or cross-story dependencies that break independent delivery
