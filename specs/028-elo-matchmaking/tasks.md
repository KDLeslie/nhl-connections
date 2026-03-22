# Tasks: Match Players Using ELO

**Input**: Design documents from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/`
**Prerequisites**: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/plan.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/spec.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/research.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/data-model.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/contracts/elo-matchmaking-api.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/quickstart.md`

**Tests**: Tests are REQUIRED. Each user story includes contract tests and integration tests, and frontend component/page coverage is included because the constitution requires automated validation for changed ranked-matchmaking behavior and Storybook-backed player-facing surfaces.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`, `tests/contract/`, `tests/integration/`
- **Frontend components**: per-component folders with component code, tests, and Storybook files
- **Backend structure**: API/controller entry points, services, repositories, models, and realtime publishers remain separate to preserve MVC boundaries

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the planned backend, frontend, realtime, and test landing zones for UC-28.

- [X] T001 Create backend UC-28 folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchmaking/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchmaking/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchmaking/`
- [X] T002 [P] Create frontend UC-28 folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchmaking/`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchmaking/`
- [X] T003 [P] Create UC-28 contract and integration test folders in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/`
- [X] T004 Create page and component landing files in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.stories.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement the shared domain, request lifecycle, authorization, realtime, and client scaffolding required by every story.

**⚠️ CRITICAL**: No user story work should be treated as complete until this phase is finished.

- [X] T005 Create `RankedMatchmakingRequest` and `MatchmakingSearchPolicy` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/rankedMatchmakingRequestModel.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/matchmakingSearchPolicyModel.js`
- [X] T006 [P] Create `MatchmakingCandidateSet` and `MatchAssignmentAttempt` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/matchmakingCandidateSetModel.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/matchAssignmentAttemptModel.js`
- [X] T007 [P] Create `MatchmakingNotification` and `MatchmakingOperationalEvent` models in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/matchmakingNotificationModel.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/models/matchmaking/matchmakingOperationalEventModel.js`
- [X] T008 Implement runtime queue, candidate, assignment-attempt, and event persistence in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchmaking/rankedMatchmakingRepository.js`
- [X] T009 [P] Implement ranked-entry authentication and eligibility enforcement for `registered_user`, `guest_user`, and `admin` in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingRequestPolicy.js`
- [X] T010 [P] Implement authoritative queue-status mapping, message-code shaping, and canonical terminology enforcement in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingStatusMapper.js`
- [X] T011 [P] Implement ranked queue API client and shared client state in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/matchmaking/rankedMatchmakingApiClient.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchmaking/rankedMatchmakingState.ts`
- [X] T012 Implement ranked queue REST controller and routes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchmaking/rankedMatchmakingController.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchmaking/rankedMatchmakingRoutes.js`
- [X] T013 Implement ranked queue realtime publisher scaffolding in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchmaking/rankedMatchmakingEventPublisher.js`

**Checkpoint**: Foundation ready. User story work can begin with stable domain entities, auth boundaries, status shapes, and transport surfaces.

---

## Phase 3: User Story 1 - Find a Balanced Ranked Opponent (Priority: P1) 🎯 MVP

**Goal**: Let an eligible ranked player enter the queue, get evaluated against in-band candidates, and receive a playable match assignment that prefers the best available connection quality within the active ELO band.

**Independent Test**: Place an established-rated player into queue with multiple compatible in-band opponents and verify the selected opponent remains inside the active allowed ELO band, uses connection-quality priority with the ELO tie-break, and results in a created match for the selected pair only.

### Tests for User Story 1 (REQUIRED) ⚠️

- [X] T014 [P] [US1] Add ranked queue entry contract coverage for accepted and denied ranked-entry outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/post-ranked-matchmaking-request.us1.contract.test.js`
- [X] T015 [P] [US1] Add ranked queue status contract coverage for matched outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/get-ranked-matchmaking-request.us1.contract.test.js`
- [X] T016 [P] [US1] Add AT-28-01 balanced-match integration coverage and ineligible-ranked-entry rejection coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_01_balanced_match.integration.test.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_ranked_queue_entry_denial.integration.test.js`
- [X] T017 [P] [US1] Add connection-priority and tied-quality ELO tie-break integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_connection_priority_within_band.integration.test.js`

### Implementation for User Story 1

- [X] T018 [US1] Implement in-band candidate evaluation and connection-priority selection in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingSelectionService.js`
- [X] T019 [US1] Implement authoritative match-assignment orchestration and eligibility recheck in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingQueueService.js`
- [X] T020 [US1] Wire ranked queue entry and status endpoints to the selection and assignment services in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchmaking/rankedMatchmakingController.js`
- [X] T021 [US1] Implement ranked queue entry, authoritative status polling, and matched-state page flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`
- [X] T022 [P] [US1] Implement baseline searching and matched presentation states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.tsx`
- [X] T023 [P] [US1] Add frontend tests and Storybook coverage for baseline queue and matched states in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.stories.tsx`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.test.tsx`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.stories.tsx`

**Checkpoint**: User Story 1 should now support queue entry, in-band candidate selection, connection-priority tie-breaking, and successful match assignment independently.

---

## Phase 4: User Story 2 - Keep Searching When No Initial Opponent Fits (Priority: P2)

**Goal**: Keep players in queue when no initial opponent qualifies, widen the active band over time, and end the request cleanly with a no-match outcome if timeout is reached.

**Independent Test**: Put a player into queue with no initial in-band opponent, then verify the request moves through expanded search and either matches under the widened band or ends with a clear timeout outcome and no forced match.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T024 [P] [US2] Add expanded-search, timeout, and canonical status or event resync contract coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/get-ranked-matchmaking-request.us2.contract.test.js`
- [X] T025 [P] [US2] Add AT-28-02 widening-search integration coverage and queue-notification reconnect or resync coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_02_search_expansion.integration.test.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_queue_notification_reconnect_resync.integration.test.js`
- [X] T026 [P] [US2] Add timeout-without-forced-match and post-timeout fresh-request re-entry integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_ranked_queue_timeout_no_forced_match.integration.test.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_timeout_reentry_creates_new_request.integration.test.js`

### Implementation for User Story 2

- [X] T027 [US2] Implement active-band expansion and timeout resolution policy in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingQueueService.js`
- [X] T028 [US2] Persist expanded-band transitions and terminal timeout outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchmaking/rankedMatchmakingRepository.js`
- [X] T029 [US2] Publish expanded-search and no-match queue events with reconnect-safe replay or resync behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchmaking/rankedMatchmakingEventPublisher.js`
- [X] T030 [US2] Implement expanded-search, timeout, and accessible queue-state messaging in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.tsx`
- [X] T031 [US2] Add expanded, timed-out, reconnected, and fresh-reentry queue-state handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/state/matchmaking/rankedMatchmakingState.ts` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`
- [X] T032 [P] [US2] Update frontend tests and Storybook coverage for expanded-search, timeout, reconnect-resync, and localized canonical queue-state outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.stories.tsx`

**Checkpoint**: User Story 2 should independently support widening search, timeout-without-match, and clear player-facing queue-state updates.

---

## Phase 5: User Story 3 - Match Provisional or Unrated Players Fairly (Priority: P3)

**Goal**: Apply provisional matchmaking rules so provisional or unrated players prefer provisional opponents first and can still match eligible established opponents when provisional policy allows it.

**Independent Test**: Queue a provisional or unrated player with both provisional and established candidates and verify provisional preference happens first, fallback to established opponents obeys policy, and no established ELO is fabricated for the provisional player.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T033 [P] [US3] Add provisional-entry and status contract coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/post-ranked-matchmaking-request.us3.contract.test.js`
- [X] T034 [P] [US3] Add AT-28-03 provisional-opponent-preference integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_03_provisional_matchmaking.integration.test.js`
- [X] T035 [P] [US3] Add provisional-fallback-to-established integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_provisional_fallback_to_established.integration.test.js`

### Implementation for User Story 3

- [X] T036 [US3] Implement provisional and unrated candidate-selection policy in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingSelectionService.js`
- [X] T037 [US3] Expose provisional-preference state and rating-status semantics in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingStatusMapper.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matchmaking/rankedMatchmakingController.js`
- [X] T038 [US3] Add provisional queue-state presentation and fallback messaging using canonical localized terminology in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`
- [X] T039 [P] [US3] Update frontend tests and Storybook coverage for provisional, fallback, and localization-safe queue outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.stories.tsx`

**Checkpoint**: User Story 3 should independently enforce provisional-matchmaking policy while preserving player-visible queue-state clarity.

---

## Phase 6: User Story 4 - Recover Cleanly When Match Creation Fails (Priority: P4)

**Goal**: Recover cleanly from creation failure by preserving wait progress, keeping the same request alive, resuming search automatically, preventing duplicate assignments, and avoiding partial matches when availability changes.

**Independent Test**: Force creation failure after a valid pair is selected, then verify both players get a delay notification, re-enter search on the same request with preserved wait progress and unchanged timeout, and never enter duplicate or partial matches.

### Tests for User Story 4 (REQUIRED) ⚠️

- [X] T040 [P] [US4] Add creation-delay and requeue contract coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/ranked-matchmaking-events.us4.contract.test.js`
- [X] T041 [P] [US4] Add AT-28-04 creation-failure recovery integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_04_creation_failure_requeue.integration.test.js`
- [X] T042 [P] [US4] Add duplicate-assignment prevention integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_duplicate_assignment_prevention.integration.test.js`
- [X] T043 [P] [US4] Add assignment-abandonment integration coverage in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_assignment_abandonment_on_availability_change.integration.test.js`

### Implementation for User Story 4

- [X] T044 [US4] Implement reservation, duplicate-assignment suppression, and abandonment handling in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingQueueService.js`
- [X] T045 [US4] Implement creation-failure recovery, preserved-timeout requeue, and operational-event recording in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingRecoveryService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/repositories/matchmaking/rankedMatchmakingRepository.js`
- [X] T046 [US4] Emit creation-delay and requeue notifications with canonical queue-state outcomes and reconnect-safe replay or resync behavior in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/matchmaking/rankedMatchmakingEventPublisher.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingStatusMapper.js`
- [X] T047 [US4] Implement delayed, requeued, and recovered-match UI flows in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx`
- [X] T048 [P] [US4] Add frontend tests and Storybook coverage for delay, requeue, and recovery outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.test.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice.stories.tsx`

**Checkpoint**: User Story 4 should independently recover from failed match creation without duplicate assignment, hidden stuck state, or partial-match leakage.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Finish documentation, operational hardening, and final validation across all stories.

- [X] T049 [P] Add player-facing queue guidance for fairness, expansion, provisional handling, delay, timeout, reconnect or resync recovery, and canonical localized terminology in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/pages/RankedQueuePage.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/matchmaking/RankedQueueStatus/RankedQueueStatus.stories.tsx`
- [X] T050 [P] Add secret-safe telemetry and operational logging hooks for timeout, duplicate-assignment, and recovery outcomes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingTelemetryService.js` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/matchmaking/rankedMatchmakingRecoveryService.js`
- [X] T051 Run the quickstart validation flow in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/quickstart.md` against `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/`, including moderated queue-state comprehension review and localized terminology checks
- [X] T052 Run `npm test`, `npm run lint`, and the project build command(s) required by CI for the full UC-28 suite described in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/plan.md`, covering `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/`

---

## Phase 8: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T053 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; can start immediately.
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories.
- **User Stories (Phases 3-6)**: Depend on Foundational completion.
- **Polish (Phase 7)**: Depends on all desired user stories being complete.

### User Story Dependencies

- **US1 (P1)**: Starts immediately after Foundational and is the MVP.
- **US2 (P2)**: Depends on Foundational and extends the same queue lifecycle introduced in US1, so it should follow US1 for lower shared-file churn.
- **US3 (P3)**: Depends on Foundational and should follow US2 because both stories refine `rankedMatchmakingStatusMapper.js`, `RankedQueueStatus.tsx`, `RankedQueueStatus.test.tsx`, `RankedQueueStatus.stories.tsx`, and `RankedQueuePage.tsx`.
- **US4 (P4)**: Depends on Foundational and builds on the selection, reservation, status, and notification behavior implemented in US1-US3.

### Dependency Graph (Story Order)

- Setup -> Foundational -> US1 (MVP)
- US1 -> US2
- US2 -> US3
- US2 -> US4
- US3 -> US4
- US1 -> Polish
- US2 -> Polish
- US3 -> Polish
- US4 -> Polish

### Within Each User Story

- Contract and integration tests must be authored before implementation and should fail first.
- Backend models and repository support precede service completion.
- Backend service behavior precedes controller and realtime finalization.
- Backend contract support precedes frontend state wiring and page integration.
- Shared UI components precede page-level integration and page tests.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel after T001 begins the module layout.
- **Foundational**: T006, T007, T009, T010, T011, and T013 can run in parallel after T005 defines the initial domain shape.
- **US1**: T014, T015, T016, and T017 can run in parallel; T022 and T023 can proceed in parallel once T021 stabilizes the baseline page flow.
- **US2**: T024, T025, and T026 can run in parallel; T029 and T032 can proceed in parallel after T027 and T030 define the expanded and timeout states.
- **US3**: T033, T034, and T035 can run in parallel; T038 and T039 can proceed in parallel once T036 and T037 settle provisional payload semantics.
- **US4**: T040, T041, T042, and T043 can run in parallel; T047 and T048 can proceed in parallel after T046 fixes the recovery notification shapes.
- **Polish**: T049 and T050 can run in parallel; T051 and T052 should run after all implementation tasks complete.

## Parallel Example: User Story 1

```bash
Task: "T014 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/post-ranked-matchmaking-request.us1.contract.test.js"
Task: "T015 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/get-ranked-matchmaking-request.us1.contract.test.js"
Task: "T016 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_01_balanced_match.integration.test.js"
Task: "T017 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_connection_priority_within_band.integration.test.js"
```

## Parallel Example: User Story 2

```bash
Task: "T024 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/get-ranked-matchmaking-request.us2.contract.test.js"
Task: "T025 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_02_search_expansion.integration.test.js"
Task: "T026 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_ranked_queue_timeout_no_forced_match.integration.test.js"
```

## Parallel Example: User Story 3

```bash
Task: "T033 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/post-ranked-matchmaking-request.us3.contract.test.js"
Task: "T034 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_03_provisional_matchmaking.integration.test.js"
Task: "T035 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_provisional_fallback_to_established.integration.test.js"
```

## Parallel Example: User Story 4

```bash
Task: "T040 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/elo-matchmaking/ranked-matchmaking-events.us4.contract.test.js"
Task: "T041 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_at28_04_creation_failure_requeue.integration.test.js"
Task: "T042 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_duplicate_assignment_prevention.integration.test.js"
Task: "T043 /home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/elo-matchmaking/test_assignment_abandonment_on_availability_change.integration.test.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. Validate US1 independently using T014-T017 and T023.
5. Demo fair in-band matchmaking and match assignment before adding expansion, provisional handling, or recovery behavior.

### Incremental Delivery

1. Deliver Setup and Foundational work once.
2. Deliver **US1** for fair in-band ranked pairing and successful match assignment.
3. Deliver **US2** for widened-search and timeout behavior.
4. Deliver **US3** for provisional or unrated matchmaking rules.
5. Deliver **US4** for creation-failure recovery, duplicate-assignment suppression, and abandonment handling.
6. Finish with Polish tasks and full quickstart validation.

### Parallel Team Strategy

1. Complete Setup and Foundational work together.
2. After Foundational:
   - Developer A: US1 backend selection and assignment orchestration.
   - Developer B: US1 frontend queue page and status components.
3. After US1 stabilizes:
   - Developer A: US2 backend expansion, timeout behavior, and queue-status page integration.
   - Developer B: US2 realtime event handling and timeout-state UI validation.
4. After US2 stabilizes:
   - Developer A: US3 provisional selection policy and status-mapper updates.
   - Developer B: US3 provisional queue-state presentation and fallback messaging.
5. After US3 stabilizes:
   - Developer A: US4 backend recovery and duplicate-assignment safeguards.
   - Developer B: US4 frontend delay and requeue feedback flows.

## Notes

- [P] tasks target different files or independent test modules and can be worked in parallel after prerequisites are met.
- `[US1]`, `[US2]`, `[US3]`, and `[US4]` map directly to the four priority-ordered user stories in `spec.md`.
- The planned `backend/`, `frontend/`, and `tests/` source folders do not currently exist in this planning snapshot; these tasks intentionally use the landing zones defined in `plan.md`.
- Each story remains independently testable at its checkpoint even though the recommended implementation order sequences US2 before US3 to avoid shared-file contention in the queue-status and page surfaces.
