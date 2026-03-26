# Quickstart: Synchronize Turns and Timers via WebSocket (UC-42)

## Objective

Validate live turn/timer synchronization behavior and clarified reconnect/ordering/observability semantics for UC-42.

## Preconditions

- Multiplayer service and match-state service are running.
- Test environment can run at least two concurrent clients in one active match.
- Test harness can simulate latency, disconnects, reconnect restoration, and prolonged disconnect windows.

## Validation Flow

### 1) Connection establishment and stability (AT-42-01)
1. Join an active match from a client with valid session.
2. Verify synchronization channel connection enters connected state and remains open during normal play.

Expected:
- Live sync channel is established and stable under normal gameplay.

### 2) Turn and timer broadcast consistency (AT-42-02, AT-42-03, AT-42-04, AT-42-08)
1. Trigger several turn transitions and timer resets/updates.
2. Verify all connected clients receive update events and apply without manual refresh.
3. Verify active-player and timer display consistency at each turn boundary.

Expected:
- Turn owner stays consistent across clients for all observed boundaries.
- Timer alignment remains within expected display tolerance.

### 3) Disconnect and reconnect resynchronization (AT-42-05)
1. Drop one participant connection during active match.
2. Confirm reconnect attempts follow exponential backoff within 30-second window.
3. Restore network and verify resync snapshot is applied before client resumes in-sync state.

Expected:
- Reconnected client converges to current authoritative turn/timer state.

### 4) Prolonged disconnect handling (AT-42-06)
1. Force disconnect and block reconnect past 30-second window.
2. Verify client receives explicit synchronization-loss feedback.
3. Verify client remains stable and does not present stale state as live.

Expected:
- Client transitions to disconnected state after retry window and remains non-crashing.

### 5) Latency and out-of-order update correction (AT-42-07)
1. Introduce latency for one participant.
2. Generate multiple turn/timer updates causing delayed/out-of-order delivery.
3. Verify client version guard rejects stale updates and converges to latest authoritative version.

Expected:
- No permanent desynchronization from delayed/out-of-order delivery.

### 6) Timer-governed disconnect turn outcome (clarified FR-008a)
1. Disconnect active turn owner while their timer is running.
2. Let turn timer expire before reconnect succeeds.
3. Verify turn outcome is recorded/applied as `turn_lost_on_timeout`.

Expected:
- Turn timer deterministically decides disconnect-time turn outcome.

### 7) Observability and diagnostics verification (clarified FR-011)
1. Trigger at least one desync incident and one reconnect success/failure path.
2. Query sync diagnostics and incident endpoints.
3. Verify diagnostics expose `persistentDesyncThresholdMs = 3000`.
4. Verify incidents unresolved more than 3 seconds after newer authoritative update receipt are classed as persistent desynchronization events.
5. Verify desync count, reconnect outcomes, and recovery-time metrics are populated.

Expected:
- Required synchronization observability signals are recorded and queryable.

## Automated Coverage Notes

- Contract automation:
  - `backend/tests/contract/uc42/turn-timer-events.contract.test.js`
  - `backend/tests/contract/uc42/reconnect-resync.contract.test.js`
  - `backend/tests/contract/uc42/sync-diagnostics.contract.test.js`
  - `backend/tests/contract/uc42/sync-rbac-access.contract.test.js`
  - `backend/tests/contract/uc42/connection-state-feedback.contract.test.js`
- Integration automation:
  - `backend/tests/integration/uc42/turn-timer-broadcast.integration.test.js`
  - `backend/tests/integration/uc42/reconnect-resync.integration.test.js`
  - `backend/tests/integration/uc42/latency-desync.integration.test.js`
  - `backend/tests/integration/uc42/reconnect-timer-overlap.integration.test.js`
  - `backend/tests/integration/uc42/loss-of-sync-feedback.integration.test.js`
- Frontend UI/service automation:
  - `frontend/src/services/sync/live-sync-client.test.ts`
  - `frontend/src/components/turn-timer-sync-panel/turn-timer-sync-panel.test.tsx`
  - `frontend/src/components/connection-status-banner/connection-status-banner.test.tsx`
  - `frontend/src/components/desync-warning-panel/desync-warning-panel.test.tsx`

## Traceability

- UC: `UCs/UC-42.md`
- SC: `SCs/SC-42.md`
- AT: `ATs/AT-42.md`
- Spec: `specs/042-synchronize-turn-timers/spec.md`
- Plan: `specs/042-synchronize-turn-timers/plan.md`
- Data model: `specs/042-synchronize-turn-timers/data-model.md`
- Contract: `specs/042-synchronize-turn-timers/contracts/turn-timer-sync-api.md`
