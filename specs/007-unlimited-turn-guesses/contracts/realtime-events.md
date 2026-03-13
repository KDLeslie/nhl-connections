# Realtime Events: Unlimited Guesses Within Turn Timer

## Events

### match.turn.validation.pending
- **When**: Validation has exceeded 500 ms for an active turn attempt.
- **Payload**:
  - matchId
  - turnId
  - attemptId
  - serverTimestamp

### match.turn.guess.rejected
- **When**: An invalid guess is rejected.
- **Payload**:
  - matchId
  - turnId
  - attemptId
  - reason
  - displayMode (full_screen|compact)
  - serverTimestamp

### match.turn.guess.accepted
- **When**: A guess is accepted and the turn ends.
- **Payload**:
  - matchId
  - turnId
  - attemptId
  - nextPlayerId
  - serverTimestamp

### match.turn.rate_limited
- **When**: Submission rate limit is active.
- **Payload**:
  - matchId
  - turnId
  - playerId
  - cooldownUntil
  - message
  - serverTimestamp

### match.turn.timer.tick
- **When**: Timer updates are broadcast to clients.
- **Payload**:
  - matchId
  - turnId
  - remainingMs
  - serverTimestamp