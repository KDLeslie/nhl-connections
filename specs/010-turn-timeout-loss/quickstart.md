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
