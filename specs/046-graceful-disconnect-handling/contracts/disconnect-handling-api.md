# Contract: Disconnect Handling Interface (UC-46)

## Purpose

Define externally visible behavior for disconnect detection, reconnect restoration, timeout-driven outcomes, and identity-safe reconnect validation in active multiplayer matches.

## Roles

- `registered_user`: active participant receiving connection updates and reconnecting to matches.
- `guest_user`: active participant receiving connection updates and reconnecting to matches.
- `admin`: operationally reviews disconnect/reconnect and timeout reliability summaries.

## Interfaces

### 1) Connection Status Event Stream

- **Transport**: WebSocket
- **Channel**: `match/{matchId}/connection-status`
- **Caller Role**: active participant with valid session

#### Event: Opponent Disconnected
- `eventType` = `opponent_disconnected`
- `matchId` (string)
- `subjectParticipantId` (string)
- `statusText` (string)
- `occurredAt` (timestamp)

#### Event: Opponent Reconnected
- `eventType` = `opponent_reconnected`
- `matchId` (string)
- `subjectParticipantId` (string)
- `statusText` (string)
- `occurredAt` (timestamp)

### 2) Reconnect to Active Match

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/reconnect`
- **Caller Role**: disconnected participant (`registered_user` or `guest_user`) with valid session

#### Request Body
- `participantId` (string)
- `sessionId` (string)

#### Request Policy Rules
- Reconnect is permitted only while match status is `active`.
- Reconnect identity MUST match original match participant identity.
- Participant action submissions remain blocked until resync snapshot is delivered.

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `reconnectStatus` = `restored`
  - `matchId` (string)
  - `participantId` (string)
  - `resyncRequired` = `true`
  - `actionEligibility` = `blocked_until_resync`

#### Identity Mismatch Response
- **Status**: `403 Forbidden`
- **Body**:
  - `reconnectStatus` = `rejected_identity_mismatch`
  - `matchId` (string)
  - `participantId` (string)
  - `actionEligibility` = `not_allowed`
  - `message` (string)

#### Timer Expired / Match Inactive Response
- **Status**: `409 Conflict`
- **Body**:
  - `reconnectStatus` (`rejected_timer_expired` | `rejected_match_not_active`)
  - `matchId` (string)
  - `participantId` (string)
  - `message` (string)

### 3) Resynchronization Snapshot Event

- **Transport**: WebSocket
- **Channel**: `match/{matchId}/sync`
- **Event**: `resync_snapshot`
- **Payload**:
  - `matchId` (string)
  - `participantId` (string)
  - `stateVersion` (integer)
  - `turnOwnerParticipantId` (string)
  - `timerRemainingMs` (integer)
  - `progressSummary` (string)
  - `publishedAt` (timestamp)

### 4) Timeout Outcome Event

- **Transport**: WebSocket
- **Channel**: `match/{matchId}/outcomes`
- **Event**: `timeout_outcome_applied`
- **Payload**:
  - `matchId` (string)
  - `losingParticipantId` (string)
  - `winningParticipantId` (string, nullable)
  - `outcomeReason` (`disconnect_timeout` | `unresponsive_timeout` | `both_disconnected_first_timer_expired`)
  - `triggerTurnId` (string)
  - `resolutionFinalizedAt` (timestamp)
  - `deliveryDeadlineMs` = `2000`
  - `deliveryLatencyMs` (integer)
  - `triggeredAt` (timestamp)

### 5) Disconnect Handling Diagnostics Summary

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/disconnect-diagnostics`
- **Caller Role**: `admin` or authorized participant with review permission

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `disconnectDetectedCount` (integer)
  - `unresponsiveFallbackCount` (integer)
  - `reconnectAttemptCount` (integer)
  - `reconnectSuccessCount` (integer)
  - `reconnectSuccessRate` (number)
  - `averageRestoreLatencyMs` (number)
  - `identityMismatchRejectCount` (integer)

## Behavioral Guarantees

- Disconnect and reconnect produce explicit user-visible status events.
- Turn timing remains authoritative during disconnect; turn expiry can cause turn loss without pausing match flow.
- If both participants remain disconnected, timeout loss is assigned to participant whose active turn timer expires first.
- For timeout outcomes, final match result delivery to each remaining player MUST occur within 2000 ms of `resolutionFinalizedAt`.
- Reconnect attempts with identity mismatch are rejected and cannot rejoin active participation.
- Successful reconnect requires resync snapshot publication before action eligibility is restored.

## Error Semantics

- Invalid or expired session reconnect attempts return authorization/session error.
- Unknown or inaccessible `matchId` returns scoped not-found/access-denied error.
- Reconnect attempts after match completion return explicit conflict response (`rejected_match_not_active`).
