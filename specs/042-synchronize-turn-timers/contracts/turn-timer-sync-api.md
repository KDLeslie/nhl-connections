# Contract: Turn and Timer Synchronization Interface (UC-42)

## Purpose

Define externally visible behavior for real-time turn/timer synchronization, reconnect/resync lifecycle, ordering/version safeguards, timer-driven disconnect outcomes, and synchronization observability outputs.

## Roles

- `registered_user`: receives live turn/timer updates and reconnect feedback.
- `guest_user`: receives live turn/timer updates and reconnect feedback.
- `admin`: can access synchronization diagnostics and reliability summaries.

## Interfaces

### 1) Subscribe to Match Synchronization Events

- **Transport**: WebSocket
- **Channel**: `match/{matchId}/sync`
- **Caller Role**: active match participant with valid session

#### Event: Turn Changed
- `eventType` = `turn_changed`
- `matchId` (string)
- `fromVersion` (integer)
- `toVersion` (integer)
- `turnOwnerId` (string)
- `timerRemainingMs` (integer)
- `publishedAt` (timestamp)

Example:

```json
{
  "eventType": "turn_changed",
  "matchId": "match-uc42",
  "fromVersion": 1,
  "toVersion": 2,
  "turnOwnerId": "participant-2",
  "timerRemainingMs": 18000,
  "publishedAt": "2026-03-25T18:00:01.000Z"
}
```

#### Event: Timer Updated
- `eventType` = `timer_updated`
- `matchId` (string)
- `fromVersion` (integer)
- `toVersion` (integer)
- `turnOwnerId` (string)
- `timerRemainingMs` (integer)
- `publishedAt` (timestamp)

Example:

```json
{
  "eventType": "timer_updated",
  "matchId": "match-uc42",
  "fromVersion": 2,
  "toVersion": 3,
  "turnOwnerId": "participant-2",
  "timerRemainingMs": 12000,
  "publishedAt": "2026-03-25T18:00:02.000Z"
}
```

#### Event: Resync Snapshot
- `eventType` = `resync_snapshot`
- `matchId` (string)
- `stateVersion` (integer)
- `turnOwnerId` (string)
- `timerRemainingMs` (integer)
- `publishedAt` (timestamp)

Example:

```json
{
  "eventType": "resync_snapshot",
  "matchId": "match-uc42",
  "stateVersion": 4,
  "turnOwnerId": "participant-1",
  "timerRemainingMs": 9000,
  "publishedAt": "2026-03-25T18:00:05.000Z"
}
```

### 2) Client Update Ordering Rule

- **Rule**: A client MUST apply an incoming update only when `toVersion > lastAppliedVersion` for that match.
- **Rule**: If `toVersion <= lastAppliedVersion`, the update MUST be ignored as stale/out-of-order.

### 3) Reconnect and Resync Behavior

- **Policy**: Reconnect attempts use exponential backoff for up to 30 seconds from disconnect detection.
- **Behavior**: On successful reconnect, server sends `resync_snapshot` before client is considered in-sync.
- **Behavior**: If reconnect window expires, client transitions to disconnected state and receives explicit sync-loss status.

### 4) Connection Status Event Stream

- **Transport**: WebSocket
- **Channel**: `match/{matchId}/connection-status`

#### Event: Connection State Changed
- `eventType` = `connection_state_changed`
- `matchId` (string)
- `playerId` (string)
- `connectionState` (`connected` | `reconnecting` | `disconnected`)
- `syncState` (`in_sync` | `resyncing` | `disconnected_sync_lost`)
- `syncStateReason` (`none` | `network_interruption` | `reconnect_window_expired`)
- `requiredAction` (`none` | `wait_for_reconnect_or_rejoin`)
- `reconnectWindowSeconds` (integer, optional)
- `occurredAt` (timestamp)

Example expired-window feedback:

```json
{
  "eventType": "connection_state_changed",
  "matchId": "match-uc42",
  "playerId": "participant-1",
  "connectionState": "disconnected",
  "syncState": "disconnected_sync_lost",
  "syncStateReason": "reconnect_window_expired",
  "requiredAction": "wait_for_reconnect_or_rejoin",
  "reconnectWindowSeconds": 30,
  "occurredAt": "2026-03-25T18:00:31.000Z"
}
```

### 5) Turn Outcome Policy During Disconnect

- **Rule**: Active turn timer remains authoritative during participant disconnect.
- **Rule**: If timer expires before participant reconnects, outcome for that participant is `turn_lost_on_timeout`.

#### Event: Turn Outcome Applied
- `eventType` = `turn_outcome_applied`
- `matchId` (string)
- `turnIndex` (integer)
- `playerId` (string)
- `outcome` (`turn_completed` | `turn_lost_on_timeout`)
- `appliedAt` (timestamp)

### 6) Synchronization Diagnostics Summary

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/sync-diagnostics`
- **Caller Role**: `admin` or match participant with review permission

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `persistentDesyncThresholdMs` = `3000`
  - `desyncIncidentCount` (integer)
  - `reconnectAttemptCount` (integer)
  - `reconnectSuccessCount` (integer)
  - `reconnectFailureCount` (integer)
  - `averageResyncTimeMs` (number)
  - `latestIncidentAt` (timestamp, nullable)

### 7) Synchronization Incident Feed

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/sync-incidents`
- **Caller Role**: `admin`

#### Query Parameters
- `from` (optional timestamp)
- `to` (optional timestamp)
- `playerId` (optional string)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `incidents` (array)
    - `incidentId` (string)
    - `playerId` (string)
    - `detectedAt` (timestamp)
    - `newerAuthoritativeUpdateReceivedAt` (timestamp, nullable)
    - `resolvedAt` (timestamp, nullable)
    - `resolutionOutcome` (`resynced` | `disconnected_timeout` | `match_ended`)
    - `timeToResyncMs` (number, nullable)

## Behavioral Guarantees

- Turn-owner and timer state updates are server-authoritative and delivered without manual refresh behavior.
- Stale/out-of-order update events cannot regress already-applied client state.
- Reconnect behavior is deterministic (30-second exponential-backoff window).
- Timer expiration while disconnected deterministically resolves the turn outcome.
- Synchronization incidents and reconnect outcomes are externally reviewable via diagnostics interfaces.

## Error Semantics

- Invalid or expired session subscription attempts are rejected with explicit authorization/session error.
- Reconnect attempts beyond window produce explicit disconnected-state feedback.
- Missing/invalid match context requests for diagnostics return explicit not-found or access-denied errors.
