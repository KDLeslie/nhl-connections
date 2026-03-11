# Data Model: See Whose Turn It Is

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\008-show-current-turn\spec.md`

## Entities

### TurnState
- **Purpose**: Authoritative turn snapshot for display.
- **Key attributes**: matchId, turnId, activePlayerId, activePlayerName, activePlayerAvatar (optional), remainingMs, expiresAt, serverTimestamp.
- **Relationships**: Broadcast to all clients via realtime updates and snapshot responses.

### ParticipantPresence
- **Purpose**: Presence and role information for UI behavior.
- **Key attributes**: playerId, role (player|spectator), connectionStatus (connected|disconnected), lastSeenAt.
- **Relationships**: Used to disable input for spectators and display active-player presence state.

### TurnIndicatorState
- **Purpose**: Derived UI state for the current-turn indicator and highlight flags.
- **Key attributes**: activePlayerId, highlightPlayerId, indicatorLabel, resyncing (true|false), statusMessage.
- **Relationships**: Derived from TurnState + ParticipantPresence.

### ResyncStatus
- **Purpose**: Client resynchronization lifecycle tracking.
- **Key attributes**: resyncRequestedAt, lastSnapshotAt, resyncState (idle|resyncing|failed), errorMessage (optional).
- **Relationships**: Controls error/ retry UI when snapshot fails.

## Validation Rules

- TurnState must always originate from server-authoritative snapshots or realtime events.
- Resyncing state is shown when the client detects desynchronization.
- Spectators can view TurnState but cannot submit gameplay actions.

## State Transitions

- **ResyncStatus**: idle -> resyncing -> idle | failed
- **TurnIndicatorState**: normal -> resyncing -> normal | error