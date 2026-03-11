# Realtime Events: See Whose Turn It Is

## Events

### match.turn.state
- **When**: Turn state changes (turn advance, reconnect snapshot broadcast).
- **Payload**:
  - matchId
  - turnId
  - activePlayerId
  - activePlayerName
  - remainingMs
  - serverTimestamp

### match.turn.desync
- **When**: Client detects desynchronization and requests a snapshot.
- **Payload**:
  - matchId
  - playerId
  - resyncRequestedAt

### match.turn.resync.failed
- **When**: Snapshot request fails.
- **Payload**:
  - matchId
  - playerId
  - errorMessage
  - serverTimestamp

### match.turn.pause
- **When**: Active player disconnects and server pauses the turn.
- **Payload**:
  - matchId
  - turnId
  - activePlayerId
  - statusMessage
  - serverTimestamp