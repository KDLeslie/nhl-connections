# Data Model: Invite Friends to Lobby

## Entities

### LobbyInvite

- **Fields**
  - `inviteId` (string, unique)
  - `lobbyId` (string)
  - `senderPlayerId` (string)
  - `friendPlayerId` (string)
  - `status` (enum: `pending`, `delivered`, `accepted`, `expired`, `failed`)
  - `createdAt` (datetime)
  - `expiresAt` (datetime)
  - `acceptedAt` (datetime, optional)
  - `reservationExpiresAt` (datetime, optional)
- **Validation rules**
  - `expiresAt` MUST be `createdAt + 24h`.
  - `reservationExpiresAt` MUST be `acceptedAt + 2m` when invite is accepted.
  - Only one active `pending` invite per friend per lobby.

### InviteDelivery

- **Fields**
  - `deliveryId` (string, unique)
  - `inviteId` (string)
  - `channel` (enum: `in_app`, `push`)
  - `status` (enum: `queued`, `sent`, `failed`)
  - `attemptCount` (integer)
  - `lastAttemptAt` (datetime)
- **Validation rules**
  - Delivery retries MUST not create duplicate invites.

### FriendPresence

- **Fields**
  - `playerId` (string)
  - `onlineStatus` (enum: `online`, `offline`)
  - `lastSeenAt` (datetime, optional)

## Relationships

- A `LobbyInvite` MAY have multiple `InviteDelivery` attempts.
- A `LobbyInvite` targets one `friendPlayerId` per lobby.
- `FriendPresence` is sourced from the friends service and referenced during invite flow.

## State Transitions

- `LobbyInvite`: `pending` -> `delivered` | `failed` | `expired`
- `LobbyInvite`: `delivered` -> `accepted` | `expired`
- `LobbyInvite`: `accepted` -> `expired` (if reservation expires before join)

## Ownership & Storage

- Invite and delivery data are session-domain runtime state.
- Identity and friend graph data remain in SQLite.
- Gameplay validation remains in Neo4j.
