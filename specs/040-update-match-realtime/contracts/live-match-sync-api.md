# Contract: Live Match Synchronization Interface (UC-40)

## Purpose

Define externally visible real-time synchronization behavior for active matches, including ordered update propagation, rapid-update batching, outage handling, reconnect/resync, conflict resolution outcomes, stale-version rejection behavior, operational-signal review interfaces, and quantified degraded-network reliability guarantees.

## Operations

### 1) Subscribe to Live Match Updates

- **Transport**: Real-time match channel (server push)
- **Channel**: `match/{matchId}/updates`
- **Caller Role**: `registered_user` or `guest_user` with valid match session

#### Event: Authoritative State Update

- **Event Type**: `match_state_update`
- **Payload**:
  - `matchId` (string)
  - `fromVersion` (integer)
  - `toVersion` (integer)
  - `state` (authoritative match snapshot)
  - `batched` (boolean)
  - `batchWindowMs` (integer; fixed `100` when `batched=true`)
  - `dispatchedAt` (timestamp)

#### Event: Conflict Resolution Result

- **Event Type**: `match_conflict_resolved`
- **Payload**:
  - `matchId` (string)
  - `winningActionId` (string)
  - `rejectedActionIds` (array)
  - `resolutionRule` = `first_valid_server_received`
  - `resolvedAt` (timestamp)

#### Event: Participant Connection Update

- **Event Type**: `participant_connection_update`
- **Payload**:
  - `matchId` (string)
  - `playerId` (string)
  - `connectionStatus` (`connected` | `interrupted` | `reconnected` | `disconnected`)
  - `timerLossApplied` (boolean)

### 2) Submit State-Changing Action

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/actions`
- **Caller Role**: `registered_user` or `guest_user` with valid session and active participation

#### Action Validity Semantics (FR-014)

An action is considered `valid` only if all receive-time checks pass:
- `turnOwnershipValid=true`
- `timerStateEligible=true`
- `sessionValid=true`
- `gameplayRuleValid=true`

If any check fails, the action is invalid and cannot win conflict resolution.

#### Accepted Action

- **Status**: `202 Accepted`
- **Body**:
  - `actionId` (string)
  - `disposition` = `accepted`
  - `message` (string)

#### Rejected by Conflict Rule

- **Status**: `409 Conflict`
- **Body**:
  - `actionId` (string)
  - `disposition` = `rejected_conflict`
  - `reason` = `first_valid_server_received`
  - `message` (string)

#### Rejected as Invalid at Receive Time

- **Status**: `422 Unprocessable Entity`
- **Body**:
  - `actionId` (string)
  - `disposition` = `rejected_invalid`
  - `failedCriteria` (array of: `turn_ownership`, `timer_state`, `session_validity`, `gameplay_rule`)
  - `message` (string)

#### Rejected During Temporary Outage

- **Status**: `503 Service Unavailable`
- **Body**:
  - `actionId` (nullable)
  - `disposition` = `rejected_outage`
  - `reason` = `service_temporarily_unavailable`
  - `message` (string)
  - `retryable` = `true`
  - `retryCondition` = `after_service_recovery_confirmed`

### 3) Rejoin/Resync Active Match

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/rejoin`
- **Caller Role**: disconnected participant with valid session

#### Rejoin Allowed

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `rejoinAllowed` = `true`
  - `currentStateVersion` (integer)
  - `state` (current authoritative snapshot)
  - `timerLossApplied` = `false`

#### Rejoin Denied After Timer-Based Loss

- **Status**: `410 Gone`
- **Body**:
  - `matchId` (string)
  - `rejoinAllowed` = `false`
  - `timerLossApplied` = `true`
  - `message` (string)

### 4) List Post-Match Operational Signals (FR-016)

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/operational-signals`
- **Caller Role**: `admin` or match participant with review access
- **Query Parameters**:
  - `signalType` (optional: `ordering_anomaly`, `resync_delay`, `outage_action_rejection`)
  - `from` (optional timestamp)
  - `to` (optional timestamp)

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `signals` (array of signal objects with `signalType`, `recordedAt`, `value`)
  - `availableForPostMatchReview` = `true`

### 5) Get Match Reliability Summary (FR-017)

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/reliability-summary`
- **Caller Role**: `admin` or match participant with review access

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `policy`:
    - `degradationWindowMinutes` = `5`
    - `resyncTargetSeconds` = `10`
    - `requiredComplianceRatePercent` = `95`
    - `requiredAuthoritativeConsistencyPercent` = `100`
  - `observed`:
    - `resyncWithinTargetRatePercent` (number)
    - `authoritativeConsistencyRatePercent` (number)
  - `policyCompliant` (boolean)

### 6) Client Version-Guard Rule

- **Rule**: Client must reject any `match_state_update` where `toVersion` is lower than the highest already-applied version for that match.

## Quantified Policy Rules

- Normal expected load: 2-8 active participants per match and up to 100 concurrent active matches.
- Rapid update consolidation uses a fixed `100 ms` batching window.
- Conflict resolution uses first valid server-received ordering with explicit receive-time validity criteria.
- State-changing actions during temporary outage are immediately rejected with explicit reason and retry condition.
- No separate disconnection-timeout removal policy is applied.
- Rejoin is allowed only before timer-based loss is applied.
- Reconnected clients receive current authoritative state before further interaction.
- Degraded-network reliability policy: for a 5-minute degraded interval affecting one participant, resync within 10 seconds after recovery in at least 95% of validated sessions with 100% authoritative-state consistency.

## Behavioral Guarantees

- Connected participants receive ordered authoritative updates without manual refresh.
- Clients must not apply out-of-order versions that regress state.
- Temporary outage messaging is explicit and non-silent.
- Server recovery restores synchronization flow and allows new updates.
- Conflict outcomes are consistently broadcast to all participants.
- Timer-driven loss outcomes remain final after application.
- Operational signals are explicitly available through post-match review interfaces.
