# Contract: Server-Authoritative Game State Interface (UC-43)

## Purpose

Define externally visible behavior for authoritative action processing, deterministic rejection semantics, replay protection, suspicious-action auditing, and reconnect resynchronization.

## Roles

- `registered_user`: submit gameplay actions and receive validation outcomes.
- `guest_user`: submit gameplay actions and receive validation outcomes.
- `admin`: access suspicious-action audit summaries and review interfaces.

## Interfaces

### 1) Submit State-Changing Action

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/actions`
- **Caller Role**: active participant (`registered_user` or `guest_user`) with valid session

#### Request Body
- `actionId` (string)
- `actionType` (string)
- `payload` (object)

#### Success: Accepted Action
- **Status**: `202 Accepted`
- **Body**:
  - `actionId` (string)
  - `validationStatus` = `accepted`
  - `stateVersion` (integer)
  - `authoritativeStateBroadcasted` = `true`

#### Rejected: Invalid/Out-of-Turn/Suspicious/Replay
- **Status**: `409 Conflict` or `422 Unprocessable Entity`
- **Body**:
  - `actionId` (string)
  - `validationStatus` (`rejected_invalid` | `rejected_out_of_turn` | `rejected_suspicious` | `rejected_replay`)
  - `reasonCode` (string)
  - `nextActionGuidance` (`retry_allowed` | `wait_for_turn` | `refresh_state` | `reauthenticate` | `blocked_for_security_review`)
  - `stateChanged` = `false`
  - `partialStateApplied` = `false`
  - `clientFeedbackRequired` = `true`

#### Rejected: Temporary Service Unavailable
- **Status**: `503 Service Unavailable`
- **Body**:
  - `actionId` (string, nullable)
  - `validationStatus` = `rejected_unavailable`
  - `reasonCode` = `service_temporarily_unavailable`
  - `nextActionGuidance` = `retry_after_recovery`
  - `stateChanged` = `false`
  - `partialStateApplied` = `false`
  - `clientFeedbackRequired` = `true`

### 2) Authoritative State Update Stream

- **Transport**: Real-time server push channel
- **Channel**: `match/{matchId}/authoritative-state`

#### Event: State Updated
- `eventType` = `authoritative_state_updated`
- `matchId` (string)
- `stateVersion` (integer)
- `state` (object)
- `appliedFromActionId` (string)
- `publishedAt` (timestamp)
- `batched` (boolean, optional)
- `batchWindowMs` (integer, optional; fixed `100` when present)

### 3) Reconnect Resynchronization

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/resync`
- **Caller Role**: reconnecting participant with valid session

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `resyncRequired` = `true`
  - `stateVersion` (integer)
  - `authoritativeStateSnapshot` (object)
  - `clientSyncState` = `in_sync`

### 4) Suspicious Action Audit Summary

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/suspicious-actions/summary`
- **Caller Role**: `admin`

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `highSeverityCountThreshold` = `5`
  - `highSeverityWindowMinutes` = `10`
  - `suspiciousRejectionCount` (integer)
  - `highSeverityEvents` (integer)
  - `lastRecordedAt` (timestamp, nullable)

### 5) Suspicious Action Audit Feed

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/suspicious-actions`
- **Caller Role**: `admin`

#### Query Parameters
- `participantId` (optional)
- `sessionId` (optional)
- `from` (optional timestamp)
- `to` (optional timestamp)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `records` (array)
    - `actionId` (string)
    - `participantId` (string)
    - `sessionId` (string)
    - `reasonCode` (string)
    - `severity` (`normal` | `high`)
    - `recordedAt` (timestamp)

## Policy Rules

- Only server-validated actions can mutate authoritative match state.
- Rejected actions MUST produce `stateChanged=false` and `partialStateApplied=false`.
- Rejected actions MUST include actionable `nextActionGuidance` aligned to rejection cause.
- Temporary outage rejection uses the same authoritative action path and returns `rejected_unavailable` rather than introducing a second competing action contract.
- Replay protection uses action-fingerprint duplicate rejection within 100ms window.
- High-severity suspicious classification triggers at 5 suspicious/tampered submissions within 10 minutes per player/session.
- Reconnecting clients must receive authoritative snapshot before in-sync status.
- Near-simultaneous submissions MUST be processed by deterministic ordering policy: ascending server receive time, then monotonic ingress sequence tie-breaker.

## Behavioral Guarantees

- Clients cannot commit authoritative state through local-only mutations.
- Unaffected clients maintain consistent authoritative state when an action is rejected.
- Valid accepted actions are followed by authoritative broadcast events.
- Suspicious/tampered rejections are auditable and queryable.
- Deterministic per-submission outcome guarantee: valid submissions can commit authoritative state while invalid submissions are rejected in isolation, with no rollback side effects on committed valid actions.

## Error Semantics

- Unauthorized or invalid-session action submissions return explicit authorization/session errors.
- Malformed payloads return explicit validation errors.
- Replay duplicates within policy window return `rejected_replay` without state mutation.
