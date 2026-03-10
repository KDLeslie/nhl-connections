# Realtime Events Contract: Turn Submission

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\spec.md`

## Channel

- **Channel**: match session realtime channel (one per match)
- **Client role**: guest_user or registered_user

## Events

### Server -> Client

- **match.turn.accepted**
  - **Payload**: matchId, chainEntryId, nextPlayerId, updatedChain, timestamp
  - **When**: A valid submission is accepted and appended to the chain.

- **match.turn.rejected**
  - **Payload**: reason, message, disambiguationOptions (optional), priorChainEntryId (optional), priorOrderIndex (optional), blocked (optional), retryAfterSeconds (optional)
  - **When**: A submission is rejected (invalid format, ambiguous name, not teammate, duplicate, validation unavailable).

- **match.turn.state**
  - **Payload**: currentPlayerId, mostRecentPlayer, timerRemainingSeconds
  - **When**: Turn state is highlighted or updated.

- **match.turn.advance**
  - **Payload**: nextPlayerId (optional), skippedPlayerIds (optional), paused (true|false)
  - **When**: Turn advances after a valid submission, including skip or pause outcomes if next players are disconnected.

### Client -> Server

- **match.turn.submit**
  - **Payload**: inputText
  - **When**: Player submits a name on their turn.

- **match.turn.disambiguate**
  - **Payload**: candidateId
  - **When**: Player selects a disambiguation option.
