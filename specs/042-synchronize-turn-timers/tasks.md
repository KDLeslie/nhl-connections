# Tasks: Synchronize Turns and Timers via WebSocket

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/`
**Prerequisites**: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/plan.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/spec.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/research.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/data-model.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/contracts/turn-timer-sync-api.md`

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for interface changes.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare repository structure and test harness for UC-42 synchronization work.

- [ ] T001 Create synchronization feature module skeletons in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/`
- [ ] T002 [P] Create frontend synchronization service directory and per-component UI directories in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/sync/`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/turn-timer-sync-panel/`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/connection-status-banner/`, and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/desync-warning-panel/`
- [ ] T003 [P] Create integration/contract test directories for UC-42 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/uc42/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/uc42/`
- [ ] T004 Add UC-42 test data fixtures for multi-client match sessions in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/fixtures/uc42-sync-fixtures.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared synchronization foundations required by all user stories.

**⚠️ CRITICAL**: No user story work should start until this phase completes.

- [ ] T005 Implement shared synchronization state-version utility in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/version-ordering-service.js`
- [ ] T006 [P] Implement shared connection lifecycle policy helper (30-second reconnect window) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/connection-policy-service.js`
- [ ] T007 [P] Implement shared desync policy constants (`persistentDesyncThresholdMs = 3000`) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/sync-policy-profile.js`
- [ ] T008 Implement WebSocket channel registration and match scoping middleware in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/websocket/sync-channel-router.js`
- [ ] T009 [P] Implement synchronization diagnostics repository abstractions in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/sync-diagnostics-repository.js`
- [ ] T010 Define UC/SC/AT traceability mapping note for implementation tasks in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/traceability-implementation.md`

**Checkpoint**: Foundational synchronization infrastructure is ready for story delivery.

---

## Phase 3: User Story 1 - Broadcast Turn and Timer Updates (Priority: P1) 🎯 MVP

**Goal**: Deliver server-authoritative turn/timer broadcasts that keep connected clients synchronized.

**Independent Test**: In a two-client active match, turn/timer updates propagate without refresh and clients remain aligned across multiple turns.

### Tests for User Story 1 (REQUIRED) ⚠️

- [ ] T011 [P] [US1] Add contract test for `turn_changed` and `timer_updated` event schema in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/uc42/turn-timer-events.contract.test.js`
- [ ] T012 [P] [US1] Add integration test for multi-turn client synchronization (AT-42-02/03/04/08) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/uc42/turn-timer-broadcast.integration.test.js`

### Implementation for User Story 1

- [ ] T013 [P] [US1] Implement `MatchSynchronizationState` model behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/match-synchronization-state.js`
- [ ] T014 [P] [US1] Implement `SynchronizationUpdateEvent` model behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/synchronization-update-event.js`
- [ ] T015 [US1] Implement authoritative turn/timer broadcast service in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/turn-timer-broadcast-service.js`
- [ ] T016 [US1] Implement client-side apply/update flow for turn/timer events in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/sync/live-sync-client.js`
- [ ] T017 [US1] Wire turn/timer UI state updates in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/turn-timer-sync-panel/turn-timer-sync-panel.tsx`
- [ ] T018 [US1] Add match-isolation guard for synchronization events by `matchId` in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/match-isolation-guard.js`

**Checkpoint**: US1 is independently functional and testable (MVP slice).

---

## Phase 4: User Story 2 - Recover State After Disconnect (Priority: P2)

**Goal**: Deliver deterministic reconnect/resync behavior with 30-second exponential-backoff policy.

**Independent Test**: Disconnect one client, restore connectivity, and verify reconnect + resync snapshot returns client to current authoritative turn/timer state.

### Tests for User Story 2 (REQUIRED) ⚠️

- [ ] T019 [P] [US2] Add contract test for reconnect/resync and connection-state events in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/uc42/reconnect-resync.contract.test.js`
- [ ] T020 [P] [US2] Add integration test for reconnect window and state resync (AT-42-05) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/uc42/reconnect-resync.integration.test.js`

### Implementation for User Story 2

- [ ] T021 [P] [US2] Implement `ParticipantConnectionSession` model behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/participant-connection-session.js`
- [ ] T022 [P] [US2] Implement `ReconnectAttemptRecord` model behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/reconnect-attempt-record.js`
- [ ] T023 [US2] Implement reconnect backoff scheduler and deadline enforcement in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/reconnect-orchestrator-service.js`
- [ ] T024 [US2] Implement `resync_snapshot` generation and dispatch logic in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/resync-snapshot-service.js`
- [ ] T025 [US2] Implement frontend connection-state UX handling (`connected/reconnecting/disconnected`) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/connection-status-banner/connection-status-banner.tsx`
- [ ] T026 [US2] Enforce disconnect-time turn outcome rule (`turn_lost_on_timeout`) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/turn-timeout-outcome-service.js`

**Checkpoint**: US2 reconnect/resync flow is independently functional and testable.

---

## Phase 5: User Story 3 - Handle Latency and Extended Connection Loss (Priority: P3)

**Goal**: Deliver stale-update rejection, persistent-desync policy enforcement, and diagnostics visibility under degraded network conditions.

**Independent Test**: Introduce latency and prolonged disconnect; confirm stale updates are ignored, persistent desync follows 3-second policy, and diagnostics endpoints report required signals.

### Tests for User Story 3 (REQUIRED) ⚠️

- [ ] T027 [P] [US3] Add contract test for diagnostics endpoints and threshold fields in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/uc42/sync-diagnostics.contract.test.js`
- [ ] T028 [P] [US3] Add integration test for latency/out-of-order correction and persistent-desync classification (AT-42-06/07) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/uc42/latency-desync.integration.test.js`

### Implementation for User Story 3

- [ ] T029 [P] [US3] Implement `DesynchronizationIncident` model behavior with 3000 ms threshold policy in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/desynchronization-incident.js`
- [ ] T030 [P] [US3] Implement `TurnOutcomeDecision` model behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/sync/turn-outcome-decision.js`
- [ ] T031 [US3] Implement stale/out-of-order message rejection and persistent-desync classification in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/sync/desync-detection-service.js`
- [ ] T032 [US3] Implement sync diagnostics APIs (`/sync-diagnostics`, `/sync-incidents`) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/sync-diagnostics-routes.js`
- [ ] T033 [US3] Implement frontend degraded-network feedback and stale-state guard messaging in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/desync-warning-panel/desync-warning-panel.tsx`

**Checkpoint**: US3 degraded-network behavior is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final quality, documentation, and validation across all stories.

- [ ] T034 [P] Update synchronization behavior documentation in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/quickstart.md`
- [ ] T035 [P] Update contract examples and policy-value references in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/042-synchronize-turn-timers/contracts/turn-timer-sync-api.md`
- [ ] T036 Run full UC-42 validation suite and lint checks via `npm test && npm run lint` from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/`
- [ ] T037 Update plan-validation evidence for UC-42 in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md`

---

## Phase 7: Analyze Remediation (UC-42)

**Purpose**: Close analyze-reported constitution and coverage gaps before merge/final sign-off.

- [ ] T038 Implement session/token + RBAC access guard for sync WebSocket channels and diagnostics endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/middleware/sync-access-control.js`
- [ ] T039 [P] Add contract tests for unauthorized/forbidden access to sync subscriptions and diagnostics endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/uc42/sync-rbac-access.contract.test.js`
- [ ] T040 [P] Add integration test for FR-008b reconnect-window and timer-expiry overlap precedence in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/uc42/reconnect-timer-overlap.integration.test.js`
- [ ] T041 [P] Add frontend component test for turn timer sync panel in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/turn-timer-sync-panel/turn-timer-sync-panel.test.tsx`
- [ ] T042 [P] Add frontend component test for connection status banner in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/connection-status-banner/connection-status-banner.test.tsx`
- [ ] T043 [P] Add frontend component test for desync warning panel in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/desync-warning-panel/desync-warning-panel.test.tsx`
- [ ] T044 [P] Add Storybook stories for UC-42 sync UI components in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/turn-timer-sync-panel/turn-timer-sync-panel.stories.tsx`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/connection-status-banner/connection-status-banner.stories.tsx`, and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/desync-warning-panel/desync-warning-panel.stories.tsx`
- [ ] T045 Add contract and integration assertions for structured loss-of-sync feedback semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/uc42/connection-state-feedback.contract.test.js` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/uc42/loss-of-sync-feedback.integration.test.js`

---

## Phase 8: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T046 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [ ] T047 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Can begin immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all story implementation.
- **Phase 3 (US1)**: Depends on Phase 2.
- **Phase 4 (US2)**: Depends on Phase 2; can proceed after US1 baseline sync channels are in place.
- **Phase 5 (US3)**: Depends on Phase 2 and leverages behavior delivered in US1/US2.
- **Phase 6 (Polish)**: Depends on completion of desired user stories.
- **Phase 7 (Analyze Remediation)**: Depends on Phase 6 and closes constitution/coverage gaps before merge.

### User Story Dependencies

- **US1 (P1)**: No dependency on other user stories; MVP-ready after Phase 2.
- **US2 (P2)**: Depends on foundational sync channels and authoritative event model from US1.
- **US3 (P3)**: Depends on US1 ordering/version logic and US2 reconnect/disconnect lifecycle.

### Within Each User Story

- Contract/integration tests MUST be defined for each story before story close; implementation may proceed in parallel after test cases are authored.
- Models before services.
- Services before route/UI integration.
- Story-specific checkpoint must pass before closing the phase.

## Parallel Execution Examples

### User Story 1

```bash
Task: "T011 [US1] Contract test for turn/timer event schema"
Task: "T012 [US1] Integration test for multi-turn synchronization"
Task: "T013 [US1] MatchSynchronizationState model"
Task: "T014 [US1] SynchronizationUpdateEvent model"
```

### User Story 2

```bash
Task: "T019 [US2] Contract test for reconnect/resync"
Task: "T020 [US2] Integration test for reconnect window"
Task: "T021 [US2] ParticipantConnectionSession model"
Task: "T022 [US2] ReconnectAttemptRecord model"
```

### User Story 3

```bash
Task: "T027 [US3] Contract test for diagnostics endpoints"
Task: "T028 [US3] Integration test for latency/desync behavior"
Task: "T029 [US3] DesynchronizationIncident model"
Task: "T030 [US3] TurnOutcomeDecision model"
```

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Deliver Phase 3 (US1) and verify independent test criteria.
3. Validate synchronization baseline before reconnect/latency extensions.

### Incremental Delivery

1. Add US2 reconnect/resync lifecycle and verify AT-42-05 behavior.
2. Add US3 degraded-network handling and diagnostics behavior.
3. Complete Phase 6 cross-cutting validation and documentation updates.

### Team Parallelization Strategy

1. Team completes Setup + Foundational phases together.
2. After foundation:
   - Engineer A: US1 broadcast pipeline + tests
   - Engineer B: US2 reconnect/resync orchestration + tests
   - Engineer C: US3 diagnostics/latency handling + tests
3. Merge by story checkpoints with contract/integration test gates.

## Notes

- `[P]` tasks are in different files and can be run concurrently.
- Story labels map tasks directly to user stories for traceability.
- Integration and contract tests are required by constitution-aligned quality gates.
- Keep server-authoritative behavior and policy constants (30-second reconnect, 3000 ms persistent-desync threshold) consistent across implementation.
