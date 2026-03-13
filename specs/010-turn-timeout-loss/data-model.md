# Data Model: Turn Timeout Loss

## Entities

### TurnTimer

- **matchId**: Match identifier
- **activeParticipantId**: Participant whose timer is running
- **expiresAt**: Authoritative server expiry timestamp
- **remainingMs**: Remaining time for UI display (derived)
- **version**: Monotonic version for resync

### TimeoutResult

- **matchId**: Match identifier
- **participantId**: Timed-out participant
- **reason**: `timeout`
- **resolvedAt**: Server timestamp for resolution
- **outcome**: `eliminated` or `match_ended`
- **winnerParticipantId**: Winner when match ends (nullable)

### MatchSession

- **matchId**: Match identifier
- **status**: `active` | `paused` | `completed`
- **activeParticipantId**: Current turn owner
- **participantStates**: Participant list with status (active/eliminated/spectator)
- **lastEventId**: Last processed event id (for idempotency)

## Relationships

- MatchSession **owns** TurnTimer for active participant
- TimeoutResult **updates** MatchSession (elimination, pause, or match completion)

## Notes

- TurnTimer and TimeoutResult are session-domain runtime data.
- Idempotency key can be derived from matchId + turn sequence + expiry timestamp.
