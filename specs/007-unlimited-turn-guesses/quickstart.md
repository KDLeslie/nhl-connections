# Quickstart: Unlimited Guesses Within Turn Timer

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\007-unlimited-turn-guesses\spec.md`

## Goal
Verify that a player can submit multiple guesses during an active turn, receive validation feedback, and have the server resolve near-expiry submissions deterministically.

## Steps

1. Start a match and ensure a player has an active turn with a visible timer.
2. Submit multiple invalid guesses within the turn and verify each rejection keeps the player on turn while the timer continues.
3. Submit a guess that triggers validation delay >500 ms and confirm the “validating” indicator appears.
4. Submit more than 5 guesses within 3 seconds and confirm rate limiting blocks further submissions for 2 seconds.
5. Submit a valid guess before timer expiry and confirm the turn ends and advances.
6. Submit a guess at the expiry boundary and confirm the server timestamp ordering decides accept vs timeout loss.

## Expected Results

- Invalid guesses show clear reasons without ending the turn.
- Valid guesses end the turn immediately.
- Rate-limited submissions are blocked with a cooldown message.
- Near-expiry decisions are deterministic based on server time.