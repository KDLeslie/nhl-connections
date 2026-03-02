# Quickstart: Enforce Server-Authoritative Game State (UC-43)

## Objective

Validate that multiplayer state changes are server-authoritative, invalid/tampered/replayed actions are rejected without partial updates, and reconnecting clients resynchronize correctly.

## Preconditions

- Multiplayer match service is running with at least two connected clients.
- Test harness can submit valid, invalid, out-of-turn, tampered, and duplicate/replay actions.
- Test harness can simulate client disconnect/reconnect timing around update delivery.

## Validation Flow

### 1) Valid action acceptance and authoritative apply/broadcast (AT-43-01, AT-43-06)
1. Submit valid action from active in-turn client.
2. Confirm server validation accepts action and updates authoritative state.
3. Confirm all connected clients receive authoritative broadcast and converge.

Expected:
- State changes occur only via server-accepted action.

### 2) Local-only mutation prevention (AT-43-02)
1. Attempt client-local state mutation without valid server action.
2. Observe server state and other clients.

Expected:
- Local-only change does not persist and does not propagate.

### 3) Invalid/out-of-turn/tampered rejection paths (AT-43-03, AT-43-04, AT-43-05)
1. Submit invalid, out-of-turn, and tampered actions.
2. Observe validation outcomes and authoritative state.

Expected:
- Rejections occur with explicit feedback (`validationStatus`, `reasonCode`, `nextActionGuidance`) and no authoritative state mutation.

### 4) No-partial-update guarantee (AT-43-08)
1. Submit invalid action that would affect multiple state fields if accepted.
2. Verify all related fields remain unchanged.

Expected:
- `partialStateApplied=false` and all authoritative fields unchanged.

### 5) Replay/idempotency behavior (clarified FR-007a/FR-007b)
1. Submit accepted action.
2. Replay identical action fingerprint within 100ms window.

Expected:
- Replay duplicate rejected as `rejected_replay` with no state mutation.

### 6) Disconnect continuity and reconnect resync (AT-43-07)
1. Submit valid action and disconnect submitting client before update reception.
2. Verify server applies update and remaining clients continue consistently.
3. Reconnect disconnected client and trigger resync endpoint/flow.

Expected:
- Reconnected client receives current authoritative snapshot and returns in-sync.

### 7) Suspicious high-severity threshold auditing (clarified FR-013a)
1. Submit suspicious/tampered actions for one player/session.
2. Reach threshold of 5 events in rolling 10-minute window.
3. Query suspicious audit summary/feed.

Expected:
- High-severity classification is present and auditable with threshold policy values.

### 8) Deterministic concurrent valid/invalid handling (FR-010a)
1. Submit one valid action and one invalid action in near-simultaneous timing.
2. Capture server ordering metadata and outcomes for both submissions.
3. Verify accepted action commit behavior and rejected action isolation behavior.

Expected:
- Server applies deterministic processing order (server receive time, then ingress tie-breaker).
- Valid action can commit authoritative state.
- Invalid action is rejected with no rollback side effects on committed valid state.

## Traceability

- UC: `UCs/UC-43.md`
- SC: `SCs/SC-43.md`
- AT: `ATs/AT-43.md`
- Spec: `specs/043-server-authoritative-state/spec.md`
- Plan: `specs/043-server-authoritative-state/plan.md`
- Data model: `specs/043-server-authoritative-state/data-model.md`
- Contract: `specs/043-server-authoritative-state/contracts/server-authoritative-state-api.md`
