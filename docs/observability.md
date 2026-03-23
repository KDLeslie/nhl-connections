# Observability Notes

## UC-07 Unlimited Turn Guesses

- Track `turn_guess_validation_delay_exceeded` whenever validation exceeds the 500 ms pending-indicator threshold.
- Track `turn_guess_rate_limit_activated` whenever submissions exceed 5 guesses within 3 seconds and cooldown starts.
- Realtime channel emits:
  - `match.turn.validation.pending`
  - `match.turn.guess.accepted`
  - `match.turn.guess.rejected`
  - `match.turn.rate_limited`
  - `match.turn.timer.tick`
- Include `matchId`, `turnId`, and `serverTimestamp` in each operational event for deterministic audit and debugging.

## UC-08 Show Current Turn

- Track `match.turn.desync` when clients detect stale turn state and request authoritative resync.
- Track `match.turn.resync.failed` when snapshot refresh fails and the UI must surface retry messaging.
- Track `match.turn.pause` when disconnect policy pauses turn progression.
- Snapshot reads should include `matchId`, `turnId`, `activePlayerId`, `remainingMs`, and `serverTimestamp` for traceable UI recovery timelines.
