# Data Model: Create Private Lobby

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\017-private-lobby\spec.md`

## Entities

### PrivateLobby
- **Purpose**: Represents a private lobby instance owned by a host.
- **Key attributes**: lobbyId, inviteCode, hostParticipantId, status (`pending` | `active` | `expired`), createdAt, expiresAt (grace window), visibility (`private`).

### LobbySettings
- **Purpose**: Optional configuration values for a private lobby.
- **Key attributes**: maxPlayers (<=4), timerRules, ruleVariants, createdByParticipantId.

### LobbyParticipant
- **Purpose**: Tracks participants and roles within the lobby.
- **Key attributes**: participantId, lobbyId, role (`host` | `invited`), joinedAt, removedAt (optional).

### InviteCredential
- **Purpose**: Controls access to the private lobby.
- **Key attributes**: inviteCode, lobbyId, status (`active` | `invalidated` | `expired`), expiresAt, regeneratedAt (optional), regeneratedByParticipantId (optional).

### LobbyCreationAttempt
- **Purpose**: Enforces idempotent lobby creation within a short window.
- **Key attributes**: attemptId, requesterParticipantId, requestFingerprint, createdAt, idempotencyWindowSeconds (30), resultLobbyId.

### LobbyConnectionAttempt
- **Purpose**: Tracks realtime connection attempts for host join/retry.
- **Key attributes**: lobbyId, participantId, attemptId, status (`connected` | `failed`), errorReason (optional), attemptedAt, reuseLobbyOnRetry (true).

## Validation Rules

- Only registered users may create private lobbies.
- maxPlayers MUST be between 2 and 4 inclusive.
- Invite regeneration invalidates the previous invite credential.
- Invite credentials expire 24 hours after creation if unused.
- Idempotency applies to identical create-lobby requests from the same requester within a 30-second window.
- Private lobbies are never listed in public matchmaking.
- Host disconnect before match start triggers a 10-minute grace window; after expiry, lobby status becomes `expired`.

## State Transitions

- **PrivateLobby**: pending -> active (host connected) -> expired (grace window elapsed without reconnection).
- **InviteCredential**: active -> invalidated (on regeneration).
