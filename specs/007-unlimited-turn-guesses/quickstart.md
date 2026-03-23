# Quickstart: Unlimited Guesses Within Turn Timer

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\spec.md`

## Goal
Verify that a player can submit multiple guesses during an active turn, receive validation feedback, and have the server resolve near-expiry submissions deterministically.

## Steps

1. Start a match and ensure a player has an active turn with a visible timer.
2. Submit multiple invalid guesses within the turn and verify each rejection keeps the player on turn while the timer continues.
3. Submit a guess that triggers validation delay >500 ms and confirm the `Validating...` indicator appears.
4. Submit more than 5 guesses within 3 seconds and confirm rate limiting blocks further submissions for 2 seconds.
5. Submit a valid guess before timer expiry and confirm the turn ends and advances.
6. Submit a guess at the expiry boundary and confirm the server timestamp ordering decides accept vs timeout loss.

## Expected Results

- Invalid guesses show clear reasons without ending the turn.
- Valid guesses end the turn immediately.
- Rate-limited submissions are blocked with a cooldown message.
- Near-expiry decisions are deterministic based on server time.

## Verification Results (2026-03-22)

- Contract tests passed for guess endpoint payloads and realtime event contracts.
- Integration tests passed for invalid flow, valid completion, validating delay, cooldown behavior, and expiry ordering.
- Acceptance suite `AT-07` is automated and passing in `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js`.
- Success-criteria alignment:
  - SC-001 and SC-002: validation and accepted-turn completion paths are covered by integration and acceptance tests.
  - SC-003: cooldown enforcement is validated by contract, integration, and acceptance coverage.
  - SC-004: boundary ordering check (`serverTimestamp < expiresAt`) is validated by expiry tests.
  - SC-005: operational delay and rate-limit events are emitted and asserted in unit and contract tests.
