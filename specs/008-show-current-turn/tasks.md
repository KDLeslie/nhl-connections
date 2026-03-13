---

description: "Task list for See Whose Turn It Is"
---

# Tasks: See Whose Turn It Is

**Input**: Design documents from `/specs/008-show-current-turn/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Confirm backend/frontend folders exist per plan in `backend/` and `frontend/`
- [ ] T002 [P] Sync lint/test commands in `package.json` with `npm test && npm run lint`
- [ ] T003 [P] Add baseline test utilities for integration/contract tests in `backend/tests/helpers/testSetup.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**?? CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 [P] Add turn state model in `backend/src/models/turnState.ts`
- [ ] T005 [P] Add participant presence model in `backend/src/models/participantPresence.ts`
- [ ] T006 [P] Add resync status model in `backend/src/models/resyncStatus.ts`
- [ ] T007 [P] Define turn indicator UI state type in `frontend/src/types/turnIndicator.ts`
- [ ] T008 [P] Add server-authoritative snapshot client in `frontend/src/services/turnStateApi.ts`
- [ ] T009 [P] Add realtime event type definitions in `backend/src/events/turnStateEvents.ts`
- [ ] T010 [P] Add turn state event handler utilities in `frontend/src/services/turnStateEvents.ts`
- [ ] T011 [P] Add auth guard middleware for turn-state access in `backend/src/api/middleware/requireSession.ts`
- [ ] T012 [P] Define traceability references in `specs/008-show-current-turn/traceability.md`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - See Current Turn and Timer (Priority: P1) ?? MVP

**Goal**: Display the current-turn indicator and timer correctly across turn advances, resync, disconnect pause, and spectator mode.

**Independent Test**: Observe active-player indicator and timer through turn advance, reconnect snapshot, desync recovery, disconnect pause, and spectator view.

### Tests for User Story 1 (REQUIRED) ??

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T013 [P] [US1] Contract test for GET `/matches/{matchId}/turn-state` in `backend/tests/contract/turnStateSnapshot.contract.test.ts`
- [ ] T014 [P] [US1] Contract test for turn-state realtime events in `backend/tests/contract/turnStateEvents.contract.test.ts`
- [ ] T015 [P] [US1] Integration test for indicator + timer display in `backend/tests/integration/turnIndicator.display.test.ts`
- [ ] T016 [P] [US1] Integration test for turn-advance updates in `backend/tests/integration/turnIndicator.advance.test.ts`
- [ ] T017 [P] [US1] Integration test for reconnect snapshot sync in `backend/tests/integration/turnIndicator.reconnect.test.ts`
- [ ] T018 [P] [US1] Integration test for desync resyncing state in `backend/tests/integration/turnIndicator.resync.test.ts`
- [ ] T019 [P] [US1] Integration test for disconnect pause UI state in `backend/tests/integration/turnIndicator.disconnect.test.ts`
- [ ] T020 [P] [US1] Integration test for spectator mode input disablement in `backend/tests/integration/turnIndicator.spectator.test.ts`
- [ ] T021 [P] [US1] Frontend component test for turn indicator rendering in `frontend/src/components/TurnIndicator/TurnIndicator.test.tsx`
- [ ] T022 [P] [US1] Frontend component test for participant highlight in `frontend/src/components/ParticipantList/ParticipantList.test.tsx`
- [ ] T023 [P] [US1] Frontend component test for resyncing state in `frontend/src/components/TurnIndicator/TurnIndicator.resync.test.tsx`

### Implementation for User Story 1

- [ ] T024 [P] [US1] Implement snapshot endpoint handler in `backend/src/api/turnState.ts`
- [ ] T025 [P] [US1] Implement turn state event publisher in `backend/src/events/turnStateEventsPublisher.ts`
- [ ] T026 [P] [US1] Implement turn indicator selector in `backend/src/services/turnIndicatorService.ts`
- [ ] T027 [US1] Wire turn-state routes in `backend/src/api/index.ts`
- [ ] T028 [P] [US1] Add TurnIndicator component in `frontend/src/components/TurnIndicator/TurnIndicator.tsx`
- [ ] T029 [P] [US1] Add ParticipantList highlight styling in `frontend/src/components/ParticipantList/ParticipantList.tsx`
- [ ] T030 [P] [US1] Add ResyncBanner component in `frontend/src/components/ResyncBanner/ResyncBanner.tsx`
- [ ] T031 [P] [US1] Add SpectatorInputOverlay to disable inputs in `frontend/src/components/SpectatorInputOverlay/SpectatorInputOverlay.tsx`
- [ ] T032 [US1] Integrate realtime turn state events in `frontend/src/services/turnStateEvents.ts`
- [ ] T033 [US1] Integrate snapshot fetch in `frontend/src/services/turnStateApi.ts`
- [ ] T034 [P] [US1] Add Storybook stories for TurnIndicator in `frontend/src/components/TurnIndicator/TurnIndicator.stories.tsx`
- [ ] T035 [P] [US1] Add Storybook stories for ParticipantList in `frontend/src/components/ParticipantList/ParticipantList.stories.tsx`
- [ ] T036 [P] [US1] Add Storybook stories for ResyncBanner in `frontend/src/components/ResyncBanner/ResyncBanner.stories.tsx`
- [ ] T037 [P] [US1] Add Storybook stories for SpectatorInputOverlay in `frontend/src/components/SpectatorInputOverlay/SpectatorInputOverlay.stories.tsx`
- [ ] T038 [US1] Update user-facing messaging copy in `frontend/src/components/TurnIndicator/messages.ts`
- [ ] T039 [US1] Update event wiring in `backend/src/events/index.ts`

**Checkpoint**: User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T040 [P] Add observability note for resync failures in `docs/observability.md`
- [ ] T041 [P] Add documentation note for turn indicator UX in `docs/ui-messaging.md`
- [ ] T042 [P] Ensure CI runs contract + integration tests in `.github/workflows/ci.yml`
- [ ] T043 Run quickstart verification from `specs/008-show-current-turn/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T044 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [ ] T045 [P] Validate the feature's success-criteria thresholds and record results in `specs/008-show-current-turn/quickstart.md`
- [ ] T046 [P] Add component-level test coverage for ResyncBanner, SpectatorInputOverlay in `frontend/src/components/ResyncBanner/ResyncBanner.test.tsx` and `frontend/src/components/SpectatorInputOverlay/SpectatorInputOverlay.test.tsx`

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
# Launch all tests for User Story 1 together:
Task: "Contract test for GET /matches/{matchId}/turn-state in backend/tests/contract/turnStateSnapshot.contract.test.ts"
Task: "Contract test for turn-state realtime events in backend/tests/contract/turnStateEvents.contract.test.ts"
Task: "Integration test for indicator + timer display in backend/tests/integration/turnIndicator.display.test.ts"
Task: "Integration test for turn-advance updates in backend/tests/integration/turnIndicator.advance.test.ts"
Task: "Integration test for reconnect snapshot sync in backend/tests/integration/turnIndicator.reconnect.test.ts"
Task: "Integration test for desync resyncing state in backend/tests/integration/turnIndicator.resync.test.ts"
Task: "Integration test for disconnect pause UI state in backend/tests/integration/turnIndicator.disconnect.test.ts"
Task: "Integration test for spectator mode input disablement in backend/tests/integration/turnIndicator.spectator.test.ts"

# Launch all frontend components in parallel:
Task: "Add TurnIndicator component in frontend/src/components/TurnIndicator/TurnIndicator.tsx"
Task: "Add ParticipantList highlight styling in frontend/src/components/ParticipantList/ParticipantList.tsx"
Task: "Add ResyncBanner component in frontend/src/components/ResyncBanner/ResyncBanner.tsx"
Task: "Add SpectatorInputOverlay in frontend/src/components/SpectatorInputOverlay/SpectatorInputOverlay.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Demo if ready

### Incremental Delivery

1. Complete Setup + Foundational ? Foundation ready
2. Add User Story 1 ? Test independently ? Demo
3. Polish phase items as needed

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: Backend snapshot + events
   - Developer B: Frontend indicator + highlight components
   - Developer C: Contract/integration tests
3. Story completes and integrates independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates (`UCs/`, `SCs/`, `ATs/`) when feature scope touches them
- Avoid vague tasks and cross-story dependencies that break independence