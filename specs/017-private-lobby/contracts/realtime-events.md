# Realtime Events: Private Lobby

## Event: `lobby.created`

**When**: A private lobby is created successfully.

**Payload**:

```json
{
  "lobbyId": "string",
  "inviteCode": "string",
  "hostParticipantId": "string",
  "status": "pending",
  "settings": {
    "maxPlayers": 4,
    "timerRules": "string",
    "ruleVariants": ["string"]
  },
  "graceWindowSeconds": 600
}
```

## Event: `lobby.invite_regenerated`

**When**: Host regenerates invite code/link before match start.

**Payload**:

```json
{
  "lobbyId": "string",
  "inviteCode": "string",
  "invalidatedPrevious": true
}
```

## Event: `lobby.participant_removed`

**When**: Host removes a participant before match start.

**Payload**:

```json
{
  "lobbyId": "string",
  "participantId": "string",
  "removedAt": "2026-03-11T22:05:00Z"
}
```

## Event: `lobby.connection_failed`

**When**: Realtime connection fails after lobby creation.

**Payload**:

```json
{
  "lobbyId": "string",
  "hostParticipantId": "string",
  "errorCode": "REALTIME_CONNECT_FAILED",
  "retryable": true
}
```
