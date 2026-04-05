# Quickstart: Graceful Disconnect Handling (UC-46)

## Objective

Validate deterministic disconnect handling behavior so active matches stay stable, reconnect restores authoritative state, and timer-based outcomes resolve absent participants fairly.

## Preconditions

- Active multiplayer match exists with two participants (A and B).
- Game timer and turn timer are active.
- Test harness can simulate explicit disconnect, silent unresponsive behavior, and reconnect attempts.
- Test harness can collect WebSocket event payloads and endpoint responses.

## Validation Flow

### 1) Detect disconnect and preserve match stability (AT-46-01)
1. Disconnect participant B during active match.
2. Observe server state and participant A experience.

Expected:
- Disconnect is detected.
- Match remains stable and playable for participant A.
- Participant A remains in match and can continue actions.

### 2) Continue match with timer running (AT-46-02)
1. Disconnect participant B while timer is running.
2. Observe timer and turn behavior.

Expected:
- Existing game timer continues counting down.
- If disconnected participant owns turn, turn can expire and be lost.
- Connected participant can continue normal gameplay flow.

### 3) Restore reconnecting participant before expiry (AT-46-03)
1. Disconnect participant B.
2. Reconnect B before game timer expires.
3. Observe restore and synchronization state.

Expected:
- Reconnect accepted for matching participant identity.
- `resync_snapshot` payload is delivered.
- Participant B regains action eligibility only after resync completes.

### 4) Validate authoritative state resynchronization (AT-46-04)
1. Disconnect participant B.
2. Have participant A perform state-changing actions.
3. Reconnect B before expiry.

Expected:
- Reconnected participant sees latest authoritative turn/timer/progress state.
- No stale or regressed state remains visible.

### 5) Timeout loss when no reconnect occurs (AT-46-05)
1. Disconnect participant B.
2. Allow timer to expire with no reconnect.

Expected:
- Timeout outcome is applied.
- Absent participant loses by timeout.
- Final results are delivered to remaining participant.

### 6) Fallback when explicit detection fails (AT-46-06)
1. Make participant B unresponsive without explicit disconnect signal.
2. Allow timer to expire.

Expected:
- Match remains stable.
- Timeout fallback resolves absent participant as loser.
- Match completes with deterministic final result.

### 7) Both-disconnected precedence validation (clarified policy)
1. Disconnect both participants and keep both absent.
2. Observe timeout progression.

Expected:
- Loss is assigned to participant whose active turn timer expires first.
- Outcome reason indicates both-disconnected-first-timer-expired semantics.

### 8) Reconnect identity mismatch rejection validation (clarified policy)
1. Attempt reconnect using identity/session not matching original participant.

Expected:
- Reconnect rejected with identity mismatch response.
- Requester remains out of active match participation.

### 9) Connection-status message visibility validation (clarified policy)
1. Trigger opponent disconnect and reconnect events.
2. Observe connected participant UI notifications.

Expected:
- Connected participant sees explicit disconnect status update.
- Connected participant sees explicit reconnect status update.

### 10) SC-005 reliability target verification
1. Execute reconnect attempts within active timer window across representative test set.
2. Record success/failure and restore completion.

Expected:
- At least 95% of within-window reconnect attempts restore synchronized active participation.

### 11) FR-007 timeout-result dissemination deadline verification
1. Trigger timeout finalization for absent participant.
2. Capture `resolutionFinalizedAt` and final-result delivery timestamp for each remaining participant.

Expected:
- Final-result delivery latency is <= 2000 ms for each remaining participant.

## Traceability

- UC: `UCs/UC-46.md`
- SC: `SCs/SC-46.md`
- AT: `ATs/AT-46.md`
- Spec: `specs/046-graceful-disconnect-handling/spec.md`
- Plan: `specs/046-graceful-disconnect-handling/plan.md`
- Research: `specs/046-graceful-disconnect-handling/research.md`
- Data model: `specs/046-graceful-disconnect-handling/data-model.md`
- Contract: `specs/046-graceful-disconnect-handling/contracts/disconnect-handling-api.md`

## Validation Evidence Notes

- Contract tests: `tests/contract/test_disconnect_handling_contract.js`
- Integration tests: `tests/integration/disconnect-handling/*.js`
- SC-005 reconnect success rate: `tests/integration/disconnect-handling/test_reconnect_success_rate_sla.js`
- SC-006 message quality rate: `tests/integration/disconnect-handling/test_connection_status_message_quality_rate.js`
