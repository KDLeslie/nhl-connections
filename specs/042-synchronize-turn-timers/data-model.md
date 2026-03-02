# Data Model: Synchronize Turns and Timers via WebSocket (UC-42)

## Entity: MatchSynchronizationState

- **Description**: Authoritative per-match state snapshot used for live synchronization.
- **Fields**:
  - `matchId` (string, unique)
  - `currentTurnOwnerId` (string)
  - `turnIndex` (integer)
  - `timerRemainingMs` (integer)
  - `stateVersion` (integer, monotonic)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - `stateVersion` increments on each accepted authoritative turn/timer transition.
  - `timerRemainingMs` cannot be negative.

## Entity: SynchronizationUpdateEvent

- **Description**: Server-published update event carrying authoritative turn/timer changes.
- **Fields**:
  - `eventId` (string, unique)
  - `matchId` (foreign key to `MatchSynchronizationState`)
  - `eventType` (enum: `turn_changed`, `timer_updated`, `resync_snapshot`)
  - `fromVersion` (integer)
  - `toVersion` (integer)
  - `turnOwnerId` (string)
  - `timerRemainingMs` (integer)
  - `publishedAt` (timestamp)
- **Validation Rules**:
  - `toVersion >= fromVersion`.
  - Update payload must represent a single authoritative version transition.

## Entity: ParticipantConnectionSession

- **Description**: Per-participant connection lifecycle state for one active match.
- **Fields**:
  - `matchId` (string)
  - `playerId` (string)
  - `connectionState` (enum: `connected`, `reconnecting`, `disconnected`)
  - `disconnectDetectedAt` (timestamp, nullable)
  - `reconnectDeadlineAt` (timestamp, nullable)
  - `lastAppliedVersion` (integer)
  - `lastResyncAt` (timestamp, nullable)
- **Validation Rules**:
  - Reconnect deadline is set to 30 seconds after disconnect detection when reconnect attempts start.
  - `lastAppliedVersion` must never decrease.

## Entity: ReconnectAttemptRecord

- **Description**: Attempt-level diagnostics for reconnect behavior.
- **Fields**:
  - `attemptId` (string, unique)
  - `matchId` (string)
  - `playerId` (string)
  - `attemptNumber` (integer)
  - `attemptedAt` (timestamp)
  - `backoffDelayMs` (integer)
  - `outcome` (enum: `success`, `failed`, `deadline_expired`)
- **Validation Rules**:
  - Backoff delay must be non-decreasing per attempt series until reconnect success or deadline expiry.

## Entity: DesynchronizationIncident

- **Description**: Diagnostic record when a participant diverges from authoritative state.
- **Fields**:
  - `incidentId` (string, unique)
  - `matchId` (string)
  - `playerId` (string)
  - `detectedAt` (timestamp)
  - `detectedClientVersion` (integer)
  - `authoritativeVersion` (integer)
  - `newerAuthoritativeUpdateReceivedAt` (timestamp, nullable)
  - `persistentDesyncThresholdMs` (integer, fixed: 3000)
  - `resolvedAt` (timestamp, nullable)
  - `resolutionOutcome` (enum: `resynced`, `disconnected_timeout`, `match_ended`)
  - `timeToResyncMs` (integer, nullable)
- **Validation Rules**:
  - `authoritativeVersion` must be greater than or equal to `detectedClientVersion`.
  - If a newer authoritative update is received, `newerAuthoritativeUpdateReceivedAt` must be captured.
  - A desynchronization incident is classified as persistent when unresolved duration exceeds `persistentDesyncThresholdMs` after `newerAuthoritativeUpdateReceivedAt`.
  - `timeToResyncMs` required when `resolutionOutcome=resynced`.

## Entity: TurnOutcomeDecision

- **Description**: Result of turn resolution when a participant is disconnected during active timer.
- **Fields**:
  - `decisionId` (string, unique)
  - `matchId` (string)
  - `turnIndex` (integer)
  - `playerId` (string)
  - `timerExpiredAt` (timestamp)
  - `wasConnectedAtExpiry` (boolean)
  - `outcome` (enum: `turn_completed`, `turn_lost_on_timeout`)
- **Validation Rules**:
  - If `wasConnectedAtExpiry=false`, outcome must be `turn_lost_on_timeout`.
  - Turn outcome must align with authoritative timer expiry event.

## Relationships

- `MatchSynchronizationState` 1:N `SynchronizationUpdateEvent`.
- `MatchSynchronizationState` 1:N `ParticipantConnectionSession`.
- `ParticipantConnectionSession` 1:N `ReconnectAttemptRecord`.
- `ParticipantConnectionSession` 1:N `DesynchronizationIncident`.
- `MatchSynchronizationState` 1:N `TurnOutcomeDecision`.

## State Transitions

### ParticipantConnectionSession
- `connected -> reconnecting`: disconnect detected; reconnect backoff schedule starts.
- `reconnecting -> connected`: reconnect succeeds before deadline; resync snapshot applied.
- `reconnecting -> disconnected`: reconnect deadline expires at 30 seconds.
- `disconnected -> connected`: explicit later recovery with full resync snapshot.

### Synchronization Update Application
- `received_update_version_n`: if `n > lastAppliedVersion`, apply update and set `lastAppliedVersion=n`.
- `received_update_version_n`: if `n <= lastAppliedVersion`, ignore as stale/out-of-order.

### Turn Outcome Under Disconnect
- `turn_active + player_disconnected + timer_expired -> turn_lost_on_timeout`.
- `turn_active + player_connected + timer_or_action_resolution -> turn_completed`.

## Data Lifecycle Rules

- Synchronization and connection records are runtime session-domain data.
- Desynchronization and reconnect diagnostics remain available for operational review windows.
- Identity/profile ownership remains in SQLite; NHL graph validation ownership remains in Neo4j.
