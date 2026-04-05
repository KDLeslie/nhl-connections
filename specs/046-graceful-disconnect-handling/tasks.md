# Tasks: Graceful Disconnect Handling (UC-46)

**Input**: Design documents from `/specs/046-graceful-disconnect-handling/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests and contract tests for changed API/WebSocket behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Every task includes an exact file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare repository structure and validation scaffolding for UC-46 work.

- [X] T001 Create UC-46 task traceability section in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md
- [X] T002 [P] Create disconnect-handling feature test modules in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/
- [X] T003 [P] Create contract test module for UC-46 in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared disconnect/reconnect primitives required by all user stories.

**⚠️ CRITICAL**: No user story implementation starts before this phase completes.

- [X] T004 Implement shared connection-state enums and lifecycle guards in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/connection/connectionStatePolicy.js
- [X] T005 [P] Implement timeout-result dissemination timing policy constants (`2000ms`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/match/timeoutResultPolicy.js
- [X] T006 [P] Implement participant identity validation helper for reconnect claims in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/reconnectIdentityGuard.js
- [X] T007 Implement realtime event publisher abstraction for connection and timeout outcome channels in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/matchEventPublisher.js
- [X] T008 [P] Implement frontend match connection-status state store scaffold in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/state/matchConnectionState.ts
- [X] T009 Implement shared backend logging/diagnostic helper for disconnect lifecycle metrics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/telemetry/disconnectDiagnosticsRecorder.js
- [X] T010 [P] Add explicit data-ownership boundary verification checklist (SQLite/Neo4j unchanged) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md

**Checkpoint**: Foundation complete. User story phases can proceed.

---

## Phase 3: User Story 1 - Continue Match on Disconnect (Priority: P1) 🎯 MVP

**Goal**: Keep active match stable when an opponent disconnects while preserving turn/timer authority and user-visible connection status updates.

**Independent Test**: Disconnect one participant mid-match and verify connected participant continues play, receives disconnect/reconnect status updates, and turn timing rules remain authoritative.

### Tests for User Story 1 (REQUIRED) ⚠️

- [X] T011 [P] [US1] Add contract test for `opponent_disconnected`/`opponent_reconnected` event payload fields in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js
- [X] T012 [P] [US1] Add contract test for turn-timer authoritative behavior during disconnect in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js
- [X] T013 [P] [US1] Add integration test for AT-46-01 disconnect detection and match stability in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_disconnect_stability.js
- [X] T014 [P] [US1] Add integration test for AT-46-02 timer continuity and lost-turn behavior during disconnect in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_disconnect_timer_continuity.js

### Implementation for User Story 1

- [X] T015 [US1] Implement disconnect detection and participant state transition handling in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/connection/disconnectDetectionService.js
- [X] T016 [US1] Implement authoritative turn/timer continuation policy for disconnected turn owner in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/match/turnTimerAuthorityService.js
- [X] T017 [US1] Implement realtime connection-status event emission (`opponent_disconnected`, `opponent_reconnected`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/connectionStatusGateway.js
- [X] T018 [US1] Implement frontend connection-status banner rendering with opponent identity + state labels in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/gameplay/ConnectionStatusBanner.tsx
- [X] T019 [P] [US1] Add component test coverage for connection-status banner in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/gameplay/ConnectionStatusBanner.test.tsx
- [X] T020 [P] [US1] Add Storybook story for connection-status banner states in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/gameplay/ConnectionStatusBanner.stories.tsx
- [X] T021 [P] [US1] Add SC-006 quality-rate integration test (`>=95%` message identity/state correctness) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_connection_status_message_quality_rate.js

**Checkpoint**: US1 is independently functional and testable.

---

## Phase 4: User Story 2 - Rejoin and Resynchronize Match (Priority: P2)

**Goal**: Restore disconnected players before timeout with authoritative resync and enforce reconnect identity protection.

**Independent Test**: Disconnect/reconnect a participant before expiry and verify state resync before action eligibility; attempt identity-mismatch reconnect and verify rejection.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T022 [P] [US2] Add contract test for `POST /api/matches/{matchId}/reconnect` success and blocked-until-resync semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js
- [X] T023 [P] [US2] Add contract test for reconnect identity mismatch rejection (`403`, `rejected_identity_mismatch`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js
- [X] T024 [P] [US2] Add integration test for AT-46-03 reconnect restore before timer expiry in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_reconnect_restore.js
- [X] T025 [P] [US2] Add integration test for AT-46-04 authoritative resync correctness after state changes while disconnected in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_reconnect_resync.js

### Implementation for User Story 2

- [X] T026 [US2] Implement reconnect API handler and match-active eligibility checks in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/reconnectController.js
- [X] T027 [US2] Implement reconnect orchestration service with identity guard integration in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/connection/reconnectService.js
- [X] T028 [US2] Implement authoritative resync snapshot publisher and action-unblock sequencing in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/resyncSnapshotGateway.js
- [X] T029 [US2] Implement frontend reconnect flow state handling (resyncing -> in sync) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/state/reconnectLifecycleState.ts
- [X] T030 [US2] Implement explicit identity-mismatch rejection message UX in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/gameplay/ReconnectStatusNotice.tsx
- [X] T031 [P] [US2] Add component test coverage for reconnect-status notice in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/gameplay/ReconnectStatusNotice.test.tsx
- [X] T032 [P] [US2] Add Storybook story for reconnect-status notice variants in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/gameplay/ReconnectStatusNotice.stories.tsx
- [X] T033 [P] [US2] Add SC-005 success-rate integration test (`>=95%` within-window reconnect restores) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_reconnect_success_rate_sla.js

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 - Resolve Non-Reconnect by Timeout (Priority: P3)

**Goal**: Resolve absent/unresponsive players through deterministic timeout outcomes, including both-disconnected precedence and FR-007 final-result delivery within 2 seconds.

**Independent Test**: Let disconnected/unresponsive players remain absent until timer expiry and verify deterministic timeout loser assignment plus final-result delivery latency <= 2 seconds to remaining players.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T034 [P] [US3] Add contract test for `timeout_outcome_applied` payload timing fields (`resolutionFinalizedAt`, `deliveryDeadlineMs`, `deliveryLatencyMs`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js
- [X] T035 [P] [US3] Add contract test for FR-007 behavioral guarantee (`<=2000ms` final-result delivery) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/contract/test_disconnect_handling_contract.js
- [X] T036 [P] [US3] Add integration test for AT-46-05 timeout loss when reconnect does not occur in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_timeout_loss.js
- [X] T037 [P] [US3] Add integration test for AT-46-06 unresponsive fallback timeout resolution in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_unresponsive_fallback.js
- [X] T038 [P] [US3] Add integration test for both-disconnected first-timer-expired loser precedence in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_both_disconnected_precedence.js
- [X] T039 [P] [US3] Add integration test for FR-007 final-result dissemination latency <= 2000ms in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/tests/integration/disconnect-handling/test_timeout_result_delivery_sla.js

### Implementation for User Story 3

- [X] T040 [US3] Implement timeout-outcome resolver service covering disconnect/unresponsive/both-disconnected precedence in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/match/timeoutOutcomeResolver.js
- [X] T041 [US3] Implement timeout-result dissemination service with per-recipient latency recording and `<=2000ms` enforcement in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/match/timeoutResultDeliveryService.js
- [X] T042 [US3] Implement timeout outcome realtime event gateway with delivery timing fields in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/realtime/timeoutOutcomeGateway.js
- [X] T043 [US3] Implement disconnect diagnostics API summary metrics for fallback and delivery-latency observability in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/disconnectDiagnosticsController.js

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final consistency, documentation, and end-to-end quality checks across all stories.

- [X] T044 [P] Update disconnect-handling quickstart validation evidence notes in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/046-graceful-disconnect-handling/quickstart.md
- [X] T045 [P] Update finalized implementation traceability matrix (`task -> FR/SC/AT`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md
- [ ] T046 Run `npm test -- tests/contract/test_disconnect_handling_contract.js` and record `command`, `pass_fail`, `duration_ms`, `failed_cases` in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md
- [ ] T047 Run `npm test -- tests/integration/disconnect-handling` and record `command`, `pass_fail`, `duration_ms`, `failed_cases` in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md
- [ ] T048 [P] Run SC-005 metric evaluation (`reconnect_success_rate >= 95%`) and record sample size + threshold result in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md
- [ ] T049 [P] Run SC-006 metric evaluation (`status_message_quality_rate >= 95%`) and record sample size + threshold result in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/tasks.md
- [X] T050 [P] Update player-facing disconnect/reconnect messaging documentation in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/README.md
- [X] T051 Validate constitution evidence checklist (frontend component tests + Storybook, Auth/RBAC checks, server-authoritative rules, integration/contract tests, traceability links) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T052 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [X] T053 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies, starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1, blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2.
- **Phase 4 (US2)**: Depends on Phase 2. Can run in parallel with US1 after foundation.
- **Phase 5 (US3)**: Depends on Phase 2. Can run in parallel with US1/US2 after foundation.
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other user stories after Foundational phase.
- **US2 (P2)**: No dependency on US1 logic; shares foundational services only.
- **US3 (P3)**: No dependency on US1/US2 logic; shares foundational services only.

### User Story Completion Order

1. **US1 (MVP)**
2. **US2**
3. **US3**

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel.
- **Foundational**: T005, T006, T008, T010 can run in parallel after T004 starts.
- **US1**: T011-T014, T019-T021 can run in parallel; T015-T018 sequence after tests.
- **US2**: T022-T025, T031-T033 can run in parallel; T026-T030 sequence after tests.
- **US3**: T034-T039 can run in parallel; T040-T043 sequence after tests.
- **Polish**: T044, T045, T048, T049, T050 can run in parallel.

## Parallel Example: User Story 1

```bash
Task: "Add contract test for connection-status payload fields in tests/contract/test_disconnect_handling_contract.js"
Task: "Add integration test for disconnect stability in tests/integration/disconnect-handling/test_disconnect_stability.js"
Task: "Add integration test for timer continuity in tests/integration/disconnect-handling/test_disconnect_timer_continuity.js"
```

## Parallel Example: User Story 2

```bash
Task: "Add reconnect success contract test in tests/contract/test_disconnect_handling_contract.js"
Task: "Add reconnect identity mismatch contract test in tests/contract/test_disconnect_handling_contract.js"
Task: "Add reconnect restore integration test in tests/integration/disconnect-handling/test_reconnect_restore.js"
Task: "Add resync correctness integration test in tests/integration/disconnect-handling/test_reconnect_resync.js"
```

## Parallel Example: User Story 3

```bash
Task: "Add timeout event timing contract tests in tests/contract/test_disconnect_handling_contract.js"
Task: "Add timeout loss integration test in tests/integration/disconnect-handling/test_timeout_loss.js"
Task: "Add unresponsive fallback integration test in tests/integration/disconnect-handling/test_unresponsive_fallback.js"
Task: "Add FR-007 latency integration test in tests/integration/disconnect-handling/test_timeout_result_delivery_sla.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: US1
4. Validate US1 independently via T011-T014
5. Demo/deploy MVP behavior for stable disconnected-opponent gameplay

### Incremental Delivery

1. Deliver US1 for stable disconnect continuity and user-visible status messaging.
2. Deliver US2 for reconnect restoration and identity-safe rejection behavior.
3. Deliver US3 for timeout fallback completion, both-disconnected precedence, and FR-007 2-second dissemination guarantee.
4. Finish with cross-cutting polish/documentation and full-suite validation.

### Parallel Team Strategy

1. Team completes Setup + Foundational together.
2. After Foundation:
   - Developer A: US1
   - Developer B: US2
   - Developer C: US3
3. Integrate story-complete slices independently and run story-level tests before merge.

## Notes

- [P] tasks target different files or independent test modules.
- [US1]/[US2]/[US3] labels map directly to spec user stories for traceability.
- Tests are written before implementation in each user story phase.
- Each user story remains independently testable after its phase checkpoint.
