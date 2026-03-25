# Tasks: Update Matches in Real Time

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/040-update-match-realtime/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for contract changes.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create base project structure and shared tooling for backend/frontend real-time work.

- [X] T001 Create backend and frontend feature directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/`
- [X] T002 Create realtime feature module skeletons in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/`
- [X] T003 [P] Create backend integration and contract test directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/`
- [X] T004 [P] Create frontend realtime service/component test directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/realtime/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/tests/realtime/`
- [X] T005 Configure workspace test/lint scripts for backend/frontend execution in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared primitives that block all user stories until complete.

**⚠️ CRITICAL**: No user story work should start until this phase is done.

- [X] T006 Implement shared match state version schema in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/realtime/matchStateVersion.js`
- [X] T007 [P] Implement shared participant connection schema in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/realtime/participantConnectionState.js`
- [X] T008 [P] Implement shared action validity evaluation schema in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/realtime/actionValidityEvaluation.js`
- [X] T009 Implement real-time event envelope and version guard utility in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/eventVersionGuard.js`
- [X] T010 Implement session and role guard middleware for match actions in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/middleware/matchSessionGuard.js`
- [X] T011 [P] Implement operational signal model and repository with retention metadata support in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/realtime/matchOperationalSignal.js` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/operationalSignalRepository.js`
- [X] T012 Implement reliability policy profile and review model in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/realtime/reliabilityPolicyProfile.js` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/realtime/matchReliabilityReview.js`
- [X] T013 Define FR-to-UC/SC/AT traceability helper map for UC-40 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/traceabilityMap.js`

**Checkpoint**: Foundation complete; user stories can proceed.

---

## Phase 3: User Story 1 - Receive live match updates during active play (Priority: P1) 🎯 MVP

**Goal**: Deliver ordered authoritative updates to connected players with no manual refresh and stale-version rejection.

**Independent Test**: Pass AT-40-01, AT-40-02, AT-40-08, and AT-40-09 using only this story’s implementation.

### Tests for User Story 1 (REQUIRED)

- [X] T014 [P] [US1] Add contract test for `match_state_update` ordering/version payload in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_match_state_update_contract.js`
- [X] T015 [P] [US1] Add integration test for propagation to all connected players in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_update_propagation.js`
- [X] T016 [P] [US1] Add frontend integration test for UI auto-update-on-receipt in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/tests/realtime/test_ui_receives_live_updates.ts`
- [X] T061 [P] [US1] Add component unit test for live match view component behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/liveMatchView/liveMatchView.test.tsx`

### Implementation for User Story 1

- [X] T017 [P] [US1] Implement authoritative state broadcast service in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/matchStateBroadcastService.js`
- [X] T018 [US1] Implement ordered version progression handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/matchStateOrderingService.js`
- [X] T019 [US1] Implement live updates subscription endpoint/channel wiring in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/subscribeMatchUpdates.js`
- [X] T020 [P] [US1] Implement client-side version guard and stale-update rejection in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/realtime/versionGuard.ts`
- [X] T021 [US1] Implement live match view component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/liveMatchView/liveMatchView.tsx` and integrate it into gameplay page container `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/gameplay/liveMatchView.tsx`

**Checkpoint**: US1 independently functional and testable.

---

## Phase 4: User Story 2 - Recover from temporary connection disruptions (Priority: P2)

**Goal**: Provide deterministic reconnect/resync and outage handling with explicit retry conditions and post-match observability.

**Independent Test**: Pass AT-40-03, AT-40-04, AT-40-05, AT-40-06, and AT-40-07 with FR-016/FR-017 interfaces available.

### Tests for User Story 2 (REQUIRED)

- [X] T022 [P] [US2] Add contract test for outage action rejection semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_outage_action_rejection_contract.js`
- [X] T023 [P] [US2] Add contract test for operational signals query interface in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_operational_signals_contract.js`
- [X] T024 [P] [US2] Add contract test for reliability summary policy payload in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_reliability_summary_contract.js`
- [X] T025 [P] [US2] Add integration test for first-time join and reconnect bootstrap to current authoritative state in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_reconnect_resync.js`
- [X] T026 [P] [US2] Add integration test for degraded-network reliability thresholds in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_degraded_network_reliability.js`
- [X] T062 [P] [US2] Add integration test for outage recovery synchronization timing thresholds (95% <=3s, 100% <=5s) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_outage_recovery_timing.js`

### Implementation for User Story 2

- [X] T027 [US2] Implement join/rejoin/resync service returning current authoritative snapshot in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/rejoinResyncService.js`
- [X] T028 [US2] Implement outage rejection handler with explicit reason and retry condition in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/outageActionRejectionService.js`
- [X] T029 [P] [US2] Implement operational signal emission for ordering/resync/outage events in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/operationalSignalEmitter.js`
- [X] T030 [US2] Implement `GET /api/matches/{matchId}/operational-signals` handler with `participantId`, `signalType`, and time-range query filters in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/getOperationalSignals.js`
- [X] T031 [US2] Implement reliability aggregation service for FR-017 policy compliance in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/reliabilitySummaryService.js`
- [X] T032 [US2] Implement `GET /api/matches/{matchId}/reliability-summary` handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/getReliabilitySummary.js`
- [X] T033 [US2] Integrate frontend reconnect flow, bounded retry policy, terminal unsynchronized state, and outage retry messaging in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/realtime/reconnectAndOutageClient.ts`

**Checkpoint**: US2 independently functional and testable.

---

## Phase 5: User Story 3 - Preserve integrity under rapid or conflicting updates (Priority: P3)

**Goal**: Enforce conflict validity semantics, batching behavior, and timer-driven disconnection/rejoin boundaries.

**Independent Test**: Pass AT-40-10, AT-40-11, AT-40-12, AT-40-13, and AT-40-14 independently.

### Tests for User Story 3 (REQUIRED)

- [X] T034 [P] [US3] Add contract test for action validity criteria rejection payload (turn/timer/session/gameplay/canonical NHL relationship checks) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_action_validity_contract.js`
- [X] T035 [P] [US3] Add contract test for conflict resolution result payload in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_conflict_resolution_contract.js`
- [X] T036 [P] [US3] Add integration test for 100ms batching consolidation behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_rapid_batching.js`
- [X] T037 [P] [US3] Add integration test for timer-driven loss and rejoin boundary in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_timer_loss_rejoin_boundary.js`

### Implementation for User Story 3

- [X] T038 [US3] Implement receive-time action validity evaluator (turn/timer/session/gameplay/canonical NHL relationship checks) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/actionValidityEvaluator.js`
- [X] T039 [US3] Implement conflict resolution service using first valid server-received action in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/conflictResolutionService.js`
- [X] T040 [US3] Implement action submission endpoint with `accepted/conflict/invalid/outage` dispositions in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/postMatchAction.js`
- [X] T041 [P] [US3] Implement rapid-update batching dispatcher (100ms window) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/rapidUpdateBatchDispatcher.js`
- [X] T042 [US3] Implement timer-driven disconnection-loss and rejoin eligibility policy service in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/disconnectionTimerPolicyService.js`
- [X] T043 [US3] Implement conflict/rejoin feedback component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/conflictAndRejoinFeedback/conflictAndRejoinFeedback.tsx` and integrate it into gameplay page container `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/gameplay/conflictAndRejoinFeedback.tsx`
- [X] T063 [P] [US3] Add component unit test for conflict/rejoin feedback behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/conflictAndRejoinFeedback/conflictAndRejoinFeedback.test.tsx`

**Checkpoint**: US3 independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final consistency, documentation, and traceability across all stories.

- [ ] T044 [P] Update UC-40 implementation notes and behavior docs in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/README.md`
- [ ] T045 Update FR-to-test traceability evidence for UC-40 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/specifications.md`
- [ ] T046 [P] Update plan congruence validation record for completed implementation mapping in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md`
- [ ] T047 Run full quality gate commands and capture output notes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/040-update-match-realtime/quickstart.md`
- [ ] T048 [P] Record terminology and wording consistency verification notes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/specifications.md`
- [X] T049 [P] Add Storybook story and per-component folder structure for live match view component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/liveMatchView/liveMatchView.stories.tsx`
- [X] T050 [P] Add Storybook story and per-component folder structure for conflict/rejoin feedback component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/conflictAndRejoinFeedback/conflictAndRejoinFeedback.stories.tsx`
- [ ] T051 Add CI workflow gates for lint, unit/integration, and contract tests on push/PR in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/.github/workflows/ci.yml`
- [X] T052 Add explicit SC-001 latency-threshold integration assertion task (95% <=1s, 100% <=3s) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_update_latency_thresholds.js`
- [X] T053 Add explicit SC-003 reconnect-resync threshold integration assertion task (95% <=5s) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_resync_latency_thresholds.js`
- [X] T054 Add explicit FR-008 concurrent-match consistency/skew integration assertion task (2-8 participants, up to 100 concurrent matches, skew <=1 version for <=1s) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_concurrent_match_consistency.js`
- [X] T055 Add explicit role-access contract matrix test for `admin`, `registered_user`, and `guest_user` on realtime subscribe/action/signal endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_role_access_matrix_contract.js`
- [X] T056 Add explicit role-access integration matrix test for realtime participation flows in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_role_access_matrix.js`
- [X] T057 Add explicit canonical NHL relationship-data validation contract test for action submission in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/realtime/test_nhl_relationship_validation_contract.js`
- [X] T058 Enforce operational-signal retention window (>=30 days) and filtered query behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/realtime/operationalSignalRepository.js` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/getOperationalSignals.js`
- [X] T059 Implement explicit first-time join bootstrap endpoint/channel wiring in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/matches/joinMatchSession.js`
- [X] T060 Add integration test for first-time join bootstrap endpoint behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/realtime/test_join_bootstrap.js`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T064 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2 completion.
- **Phase 4 (US2)**: Depends on Phase 2 completion; can run in parallel with US1 after foundation.
- **Phase 5 (US3)**: Depends on Phase 2 completion; can run in parallel with US1/US2 after foundation.
- **Phase 6 (Polish)**: Depends on completion of desired user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after foundational tasks.
- **US2 (P2)**: No hard dependency on US1; independently testable once foundational tasks are complete.
- **US3 (P3)**: No hard dependency on US1/US2; independently testable once foundational tasks are complete.

### Recommended Completion Order

1. Finish MVP with **US1** first.
2. Deliver **US2** recovery/observability features.
3. Deliver **US3** rapid/conflict integrity features.

---

## Parallel Execution Examples

## Parallel Example: User Story 1

```bash
Task: "T014 Contract test for match_state_update payload in backend/tests/contract/realtime/test_match_state_update_contract.js"
Task: "T015 Integration test for propagation in backend/tests/integration/realtime/test_update_propagation.js"
Task: "T016 Frontend integration test in frontend/tests/realtime/test_ui_receives_live_updates.ts"
Task: "T017 Implement backend broadcast service in backend/src/services/realtime/matchStateBroadcastService.js"
Task: "T020 Implement frontend version guard in frontend/src/services/realtime/versionGuard.ts"
```

## Parallel Example: User Story 2

```bash
Task: "T022 Contract outage-rejection test in backend/tests/contract/realtime/test_outage_action_rejection_contract.js"
Task: "T023 Contract operational-signals test in backend/tests/contract/realtime/test_operational_signals_contract.js"
Task: "T024 Contract reliability-summary test in backend/tests/contract/realtime/test_reliability_summary_contract.js"
Task: "T025 Integration first-time join + reconnect bootstrap test in backend/tests/integration/realtime/test_reconnect_resync.js"
Task: "T029 Implement operational signal emitter in backend/src/services/realtime/operationalSignalEmitter.js"
```

## Parallel Example: User Story 3

```bash
Task: "T034 Contract action-validity test in backend/tests/contract/realtime/test_action_validity_contract.js"
Task: "T035 Contract conflict-result test in backend/tests/contract/realtime/test_conflict_resolution_contract.js"
Task: "T036 Integration rapid-batching test in backend/tests/integration/realtime/test_rapid_batching.js"
Task: "T037 Integration timer-loss boundary test in backend/tests/integration/realtime/test_timer_loss_rejoin_boundary.js"
Task: "T041 Implement rapid-update batch dispatcher in backend/src/services/realtime/rapidUpdateBatchDispatcher.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. Validate AT-40-01/02/08/09 behavior and stop for MVP review.

### Incremental Delivery

1. Deliver US1 (MVP real-time propagation/order).
2. Deliver US2 (reconnect/recovery + FR-016/FR-017 observability/reliability interfaces).
3. Deliver US3 (conflict validity + batching + timer/rejoin boundaries).
4. Finish polish and full quality gates.

### Format Validation

All tasks use required checklist format:
- Markdown checkbox prefix `- [ ]`
- Sequential task IDs `T001` to `T063`
- `[P]` marker only on parallelizable tasks
- `[US#]` label on user story tasks only
- Each task includes an exact file path
