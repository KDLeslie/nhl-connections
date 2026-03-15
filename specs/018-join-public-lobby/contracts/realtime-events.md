# Realtime Events: Public Lobby Join

## Events

### public_lobby.assigned

- **When**: A player is assigned to a public lobby after matchmaking.
- **Payload**:
  - `assignmentId` (string)
  - `lobbyId` (string)
  - `participantId` (string)
  - `stateSnapshot` (object)

### public_lobby.no_lobby

- **When**: Matchmaking finds no suitable lobby.
- **Payload**:
  - `options` (array: `continue_search`, `create_new_lobby`, `return_main_menu`)
  - `message` (string)

### public_lobby.retrying

- **When**: The selected lobby becomes full before join completes and matchmaking restarts.
- **Payload**:
  - `retryAfterSeconds` (integer)
  - `message` (string)

### public_lobby.connection_failed

- **When**: Realtime connection fails after assignment.
- **Payload**:
  - `assignmentId` (string)
  - `lobbyId` (string)
  - `reason` (string)
  - `retryable` (boolean)

### public_lobby.state_sync

- **When**: Lobby state is synchronized after successful connection.
- **Payload**:
  - `lobbyId` (string)
  - `participants` (array)
  - `readyStatus` (object: participant readiness keyed by `participantId`)
  - `settings` (object)
  - `stateVersion` (integer)
