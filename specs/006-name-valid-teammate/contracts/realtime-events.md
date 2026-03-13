# Realtime Events Contract: Turn Submission

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\spec.md`

## Channel

- **Channel**: match session realtime channel (one per match)
- **Client role**: guest_user or registered_user

## Events

### Server -> Client

- **match.turn.accepted**
  - **Payload**: matchId, chainEntryId, nextPlayerId, updatedChain, timestamp, clientSubmissionId
  - **When**: A valid submission is accepted and appended to the chain, including a successful same-turn idempotent retry response.

- **match.turn.rejected**
  - **Payload**: reason, message, clientSubmissionId, disambiguationOptions (optional), priorChainEntryId (optional), priorOrderIndex (optional), blocked (optional), retryAfterSeconds (optional)
  - **When**: A submission is rejected (invalid format, ambiguous name, not teammate, duplicate, validation unavailable).

- **match.turn.state**
  - **Payload**: currentPlayerId, mostRecentPlayer, timerRemainingSeconds
  - **When**: Turn state is highlighted or updated.

- **match.turn.advance**
  - **Payload**: nextPlayerId (optional), skippedPlayerIds (optional), paused (true|false)
  - **When**: Turn advances after a valid submission by skipping disconnected players in seating order and pausing only if no connected players remain.

### Client -> Server

- **match.turn.submit**
  - **Payload**: inputText, clientSubmissionId
  - **When**: Player submits a name on their turn.

- **match.turn.disambiguate**
  - **Payload**: candidateId, clientSubmissionId
  - **When**: Player selects a disambiguation option for the original submission attempt.