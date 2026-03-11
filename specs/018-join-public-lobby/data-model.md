# Data Model: Join Public Lobby

## Entities

### PublicLobby

- **Fields**
  - `lobbyId` (string, unique)
  - `status` (enum: `open`, `filling`, `in_progress`, `closed`)
  - `maxPlayers` (integer)
  - `currentPlayers` (integer)
  - `region` (string)
  - `settings` (object: rule variants, timers, match options)
  - `createdAt` (datetime)
  - `updatedAt` (datetime)
  - `stateVersion` (integer)
- **Validation rules**
  - `status` MUST be `open` or `filling` for new assignments.
  - `currentPlayers` MUST be `< maxPlayers` for assignment.

### MatchmakingRequest

- **Fields**
  - `requestId` (string, unique)
  - `playerId` (string)
  - `role` (enum: `registered_user`, `guest_user`)
  - `region` (string)
  - `settings` (object)
  - `status` (enum: `pending`, `assigned`, `no_lobby`, `failed`)
  - `attemptCount` (integer)
  - `createdAt` (datetime)
  - `updatedAt` (datetime)
- **Validation rules**
  - Only one active `pending` request per player.
  - `settings` MUST match lobby compatibility criteria.

### LobbyAssignment

- **Fields**
  - `assignmentId` (string, unique)
  - `requestId` (string, foreign key)
  - `lobbyId` (string, foreign key)
  - `playerId` (string)
  - `participantId` (string)
  - `status` (enum: `assigned`, `connecting`, `connected`, `failed`, `denied`)
  - `assignedAt` (datetime)
  - `expiresAt` (datetime)
  - `connectToken` (string)
- **Validation rules**
  - `expiresAt` SHOULD be short-lived (matches idempotency window).
  - `status` MUST be `failed` when realtime connection fails.

### LobbyStateSnapshot

- **Fields**
  - `lobbyId` (string)
  - `participants` (array of participant summaries)
  - `settings` (object)
  - `readyStatus` (object)
  - `stateVersion` (integer)
  - `capturedAt` (datetime)

### JoinAttempt

- **Fields**
  - `attemptKey` (string, hash of player + preferences)
  - `playerId` (string)
  - `windowStartedAt` (datetime)
  - `lastAssignmentId` (string)
  - `lastOutcome` (enum: `assigned`, `no_lobby`, `failed`, `denied`)
- **Validation rules**
  - Repeated attempts with the same `attemptKey` within 30 seconds MUST not create duplicate assignments.

## Relationships

- A `MatchmakingRequest` MAY produce one `LobbyAssignment`.
- A `LobbyAssignment` references exactly one `PublicLobby`.
- A `LobbyStateSnapshot` is captured for each successful assignment.
- A `JoinAttempt` guards multiple `MatchmakingRequest` submissions from the same player.

## State Transitions

- `MatchmakingRequest`: `pending` -> `assigned` | `no_lobby` | `failed`
- `LobbyAssignment`: `assigned` -> `connecting` -> `connected`
- `LobbyAssignment`: `assigned` | `connecting` -> `failed` (realtime connection failure)
- `LobbyAssignment`: `assigned` -> `denied` (late-join policy or auth failure)

## Ownership & Storage

- Lobby runtime data (requests, assignments, snapshots) is session-domain runtime state.
- Identity/role data remains in SQLite.
- Gameplay validation remains in Neo4j.
