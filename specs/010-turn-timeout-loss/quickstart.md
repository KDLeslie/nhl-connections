# Quickstart: Turn Timeout Loss

## Goal

Validate that timeout loss is applied deterministically, broadcast to all participants, and the match advances or ends correctly.

## Prerequisites

- Active match session with server-authoritative timer
- Ability to simulate near-deadline submissions and disconnects

## Steps

1. Start a match and let the active player's timer reach zero without a valid move.
2. Confirm timeout result is broadcast with player, reason, and timestamp.
3. Submit a valid move just before expiry and confirm it is accepted.
4. Submit a valid move just after expiry and confirm it is rejected and timeout applies.
5. Simulate client timer drift and confirm server-authoritative timeout outcome with resync.
6. Disconnect the active player and allow timer to expire; confirm timeout applies normally.
7. Trigger duplicate timeout events and confirm idempotent resolution.

## Expected Results

- Timeout loss applied exactly once.
- Match advances or ends per elimination rules.
- All clients converge to the same authoritative state within 2 seconds.

## Traceability

- UC-10 main success flow: steps 1, 2, and 7
- UC-10 extension 3a (deadline boundary): steps 3 and 4
- UC-10 extension 2a (client/server drift): step 5
- UC-10 extension 4a (disconnect while active): step 6
- AT-10 automated suite:
  - AT-10-01 -> timeout application, broadcast, and post-timeout blocking
  - AT-10-02 -> pre-expiry acceptance
  - AT-10-03 -> post-expiry rejection and single terminal state
  - AT-10-04 -> authoritative timeout during client drift + resync
  - AT-10-05 -> disconnect timeout enforcement
  - AT-10-06 -> timeout-driven match termination and winner declaration
  - AT-10-07 -> idempotent duplicate timeout handling
- Success criteria instrumentation:
  - SC-001 broadcast latency -> `backend/tests/integration/timeout-latency.test.js`
  - SC-002 authority consistency -> `backend/tests/integration/timeout-authority-metrics.test.js`
  - SC-003 idempotency rate -> `backend/tests/integration/timeout-idempotency-metrics.test.js`
  - SC-004 resync timing -> `backend/tests/integration/timeout-resync-metrics.test.js`
