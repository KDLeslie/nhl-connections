# Data Model: Join Real-Time Multiplayer Match

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\005-join-realtime-match\spec.md`

## Entities

### MatchSession
- **Purpose**: Live multiplayer game instance with current state and participants.
- **Key attributes**: matchId, status (forming|active|paused|completed|cancelled), participantIds, ruleset, timerSettings, chainProgress, lateJoinAllowed.
- **Relationships**: Has many PlayerSlot; may be linked to a Lobby when created from private lobby.

### Lobby
- **Purpose**: Private joinable session identified by code.
- **Key attributes**: lobbyCode, capacity, currentCount, status (open|full|closed), expiresAt.
- **Relationships**: Maps to a MatchSession when active.

### JoinRequest
- **Purpose**: Player-initiated request to enter a match or lobby.
- **Key attributes**: requestId, playerId (guest or registered), matchType (random|private), lobbyCode (optional), createdAt, status (pending|accepted|rejected|expired), failureReason (optional).
- **Relationships**: On acceptance, results in a PlayerSlot in a MatchSession.

### PlayerSlot
- **Purpose**: Assigned seat in a MatchSession.
- **Key attributes**: slotId, matchId, participantId, assignedAt, active (true|false).
- **Relationships**: Belongs to one MatchSession; represents a single player assignment.

### SessionStateSnapshot
- **Purpose**: Synchronized state sent to a joining player.
- **Key attributes**: matchId, participantIds, ruleset, timerSettings, chainProgress, matchStatus, serverTimestamp.
- **Relationships**: Derived from MatchSession at join time.

## Validation Rules

- Lobby code must be well-formed, refer to an active lobby, and have available capacity.
- Exactly one PlayerSlot is created per accepted JoinRequest.
- Late-join is allowed only when MatchSession.lateJoinAllowed is true.
- Duplicate JoinRequests from the same session are rejected or deduplicated to prevent multiple slots.

## State Transitions

- **JoinRequest**: pending -> accepted | rejected | expired
- **Lobby**: open -> full | closed
- **MatchSession**: forming -> active -> paused -> completed | cancelled
