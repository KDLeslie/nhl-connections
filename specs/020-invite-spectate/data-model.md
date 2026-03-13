# Data Model: Invite Friends to Spectate

**Feature**: Invite friends to spectate active matches

## Entities

### SpectateInvite

- **Purpose**: Track invitations for friends to join a match as spectators.
- **Fields**:
  - `inviteId` (string, unique)
  - `matchId` (string)
  - `senderUserId` (string)
  - `friendUserId` (string)
  - `status` (enum: `pending`, `delivered`, `queued`, `accepted`, `expired`, `rejected`, `failed`)
  - `deliveryChannel` (enum: `in_app`, `push`, `mixed`)
  - `deliveryStatus` (enum: `delivered`, `queued`, `failed`)
  - `expiresAt` (timestamp, +24h from creation)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
  - `lastErrorCode` (string, optional)

- **Validation Rules**:
  - Unique `(matchId, friendUserId)` for active `pending|delivered|queued` invites.
  - Reject creation if friend already spectating.
  - `expiresAt` set at creation; acceptance after expiry is invalid.

- **State Transitions**:
  - `pending` -> `delivered` | `queued` | `failed`
  - `delivered|queued` -> `accepted` | `expired` | `rejected`
  - `failed` -> `pending` (retry)

### SpectatorSession

- **Purpose**: Represent a realtime spectator connection for a match.
- **Fields**:
  - `sessionId` (string, unique)
  - `matchId` (string)
  - `spectatorUserId` (string)
  - `connectionId` (string)
  - `status` (enum: `connecting`, `active`, `failed`, `closed`)
  - `connectedAt` (timestamp)
  - `disconnectedAt` (timestamp, optional)

- **Validation Rules**:
  - Max 10 `active` sessions per `matchId`.
  - Assign role only after `status=active`.

### SpectatorPresence

- **Purpose**: Track online/offline state for invite flow decisions.
- **Fields**:
  - `userId` (string, unique)
  - `isOnline` (boolean)
  - `lastSeenAt` (timestamp)

## Relationships

- `SpectateInvite.matchId` -> active match session (runtime scope)
- `SpectateInvite.friendUserId` -> identity/social profile (SQLite)
- `SpectatorSession.matchId` -> active match session (runtime scope)
- `SpectatorSession.spectatorUserId` -> identity/social profile (SQLite)

## Ownership & Storage

- **SQLite**: identity/social data, invite metadata, presence status.
- **Neo4j**: unchanged; no new writes.
- **Runtime**: match session + spectator connection state stored in session domain services.
