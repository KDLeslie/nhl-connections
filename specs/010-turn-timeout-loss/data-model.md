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

### MatchState

- **matchId**: Match identifier
- **status**: `active` | `ended`
- **activeParticipantId**: Current turn owner
- **participants**: Participant list with status (active/eliminated/spectator)
- **lastEventId**: Last processed event id (for idempotency)

## Relationships

- MatchState **owns** TurnTimer for active participant
- TimeoutResult **updates** MatchState (elimination or match end)

## Notes

- TurnTimer and TimeoutResult are session-domain runtime data.
- Idempotency key can be derived from matchId + turn sequence + expiry timestamp.
