# Realtime Events: Timeout Resolution

## Event: `timeout.resolved`

**When**: The server applies timeout loss for the active participant.

**Payload**:

```json
{
  "matchId": "string",
  "participantId": "string",
  "reason": "timeout",
  "resolvedAt": "2026-03-11T20:20:00Z",
  "outcome": "eliminated",
  "winnerParticipantId": "string"
}
```

## Event: `timer.resync`

**When**: Client timer diverges or misses a timeout resolution.

**Payload**:

```json
{
  "matchId": "string",
  "activeParticipantId": "string",
  "expiresAt": "2026-03-11T20:21:00Z",
  "version": 12
}
```
