# Contract: Live Match Synchronization Interface (UC-40)

## Purpose

Define the realtime synchronization, batching, connection-state, and reliability extensions that sit on top of the canonical authoritative action and resynchronization contract defined in UC-43.

## Operations

### 1) Authoritative State Update Stream

- **Transport**: Real-time server push
- **Channel**: `match/{matchId}/authoritative-state`
- **Caller Role**: `registered_user` or `guest_user` with valid match session

#### Event: Authoritative State Updated

- **Event Type**: `authoritative_state_updated`
- **Payload**:
  - `matchId` (string)
  - `stateVersion` (integer)
  - `state` (authoritative match snapshot)
  - `appliedFromActionId` (string)
  - `publishedAt` (timestamp)
  - `batched` (boolean)
  - `batchWindowMs` (integer; fixed `100` when `batched=true`)

#### Event: Action Conflict Resolved

- **Event Type**: `action_conflict_resolved`
- **Payload**:
  - `matchId` (string)
  - `winningActionId` (string)
  - `rejectedActionIds` (array)
  - `resolutionRule` = `first_valid_server_received`
  - `resolvedAt` (timestamp)

#### Event: Participant Connection State Changed

- **Event Type**: `participant_connection_state_changed`
- **Payload**:
  - `matchId` (string)
  - `participantId` (string)
  - `connectionState` (`connected` | `disconnected` | `rejoining` | `unresponsive`)
  - `timerLossApplied` (boolean)

### 2) Submit State-Changing Action

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/actions`
- **Caller Role**: `registered_user` or `guest_user` with valid session and active participation

#### Contract Rule

- This endpoint uses the canonical request and response vocabulary from UC-43.
- UC-40 does not introduce a second public action path or alternate response shape.
- Temporary outage rejections must use the UC-43 `503 Service Unavailable` branch with `validationStatus=rejected_unavailable`.

### 3) Reconnect and Resynchronize

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/resync`
- **Caller Role**: reconnecting participant with valid session

#### Contract Rule

- This endpoint uses the canonical resynchronization path and response vocabulary from UC-43.
- UC-40 does not introduce a competing `/rejoin` public contract.

### 4) List Post-Match Operational Signals

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/operational-signals`
- **Caller Role**: `admin` or match participant with review access

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `signals` (array of signal objects with `signalType`, `recordedAt`, `value`)
  - `availableForPostMatchReview` = `true`

### 5) Get Match Reliability Summary

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/reliability-summary`
- **Caller Role**: `admin` or match participant with review access

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `policy`
    - `degradationWindowMinutes` = `5`
    - `resyncTargetSeconds` = `10`
    - `requiredComplianceRatePercent` = `95`
    - `requiredAuthoritativeConsistencyPercent` = `100`
  - `observed`
    - `resyncWithinTargetRatePercent` (number)
    - `authoritativeConsistencyRatePercent` (number)
  - `policyCompliant` (boolean)

### 6) Client Version-Guard Rule

- **Rule**: Client must reject any `authoritative_state_updated` event where `stateVersion` is lower than the highest already-applied version for that match.

## Quantified Policy Rules

- Normal expected load: 2-8 active participants per match and up to 100 concurrent active matches.
- Rapid update consolidation uses a fixed `100 ms` batching window.
- Conflict resolution uses first valid server-received ordering with explicit receive-time validity criteria.
- Reconnected clients receive current authoritative state before further interaction.
- Rejoin is allowed only before timer-based loss is applied.

## Behavioral Guarantees

- Connected participants receive ordered authoritative updates without manual refresh.
- Clients must not apply out-of-order versions that regress state.
- Temporary outage messaging is explicit and non-silent.
- Conflict outcomes are consistently broadcast to all participants.
- Timer-driven loss outcomes remain final after application.
