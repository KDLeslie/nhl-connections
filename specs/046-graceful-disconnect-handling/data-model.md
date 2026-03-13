# Data Model: Graceful Disconnect Handling (UC-46)

## Entity: MatchSession

- **Description**: Authoritative multiplayer match instance with timer, turn progression, and terminal outcome.
- **Fields**:
  - `matchId` (string, unique)
  - `status` (enum: `forming`, `active`, `paused`, `completed`, `cancelled`)
  - `currentTurnId` (string)
  - `currentTurnOwnerParticipantId` (string)
  - `timerRemainingMs` (integer)
  - `startedAt` (timestamp)
  - `completedAt` (timestamp, nullable)
- **Validation Rules**:
  - Only `active` or `paused` sessions accept reconnect restoration.
  - `completed` and `cancelled` sessions reject new gameplay actions.

## Entity: PlayerParticipationState

- **Description**: Per-participant connection and eligibility state within a match.
- **Fields**:
  - `matchId` (string)
  - `participantId` (string)
  - `connectionState` (enum: `connected`, `disconnected`, `unresponsive`, `rejoining`)
  - `actionEligibility` (enum: `eligible`, `blocked_until_resync`, `timeout_lost`)
  - `lastStateChangeAt` (timestamp)
  - `disconnectReason` (string, nullable)
- **Validation Rules**:
  - `disconnected`, `unresponsive`, and `rejoining` states require `actionEligibility=blocked_until_resync` unless already `timeout_lost`.
  - `timeout_lost` is terminal for match participation.

## Entity: ReconnectAttempt

- **Description**: Attempt by a disconnected participant to rejoin active match.
- **Fields**:
  - `reconnectAttemptId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `attemptedAt` (timestamp)
  - `identityValidated` (boolean)
  - `result` (enum: `restored`, `rejected_identity_mismatch`, `rejected_match_not_active`, `rejected_timer_expired`)
- **Validation Rules**:
  - Reconnect is accepted only when identity matches original participant and match is still active.
  - Identity mismatch always yields `rejected_identity_mismatch`.

## Entity: ResyncSnapshot

- **Description**: Authoritative snapshot sent during successful reconnect before action re-enable.
- **Fields**:
  - `snapshotId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `turnOwnerParticipantId` (string)
  - `timerRemainingMs` (integer)
  - `stateVersion` (integer)
  - `progressSummary` (string)
  - `publishedAt` (timestamp)
- **Validation Rules**:
  - Snapshot must be emitted before participant transitions back to `actionEligibility=eligible`.
  - Snapshot values must reflect latest authoritative state version.

## Entity: TimeoutOutcomeRecord

- **Description**: Deterministic outcome record when timer-driven loss is applied.
- **Fields**:
  - `timeoutOutcomeId` (string, unique)
  - `matchId` (string)
  - `losingParticipantId` (string)
  - `winningParticipantId` (string, nullable)
  - `outcomeReason` (enum: `disconnect_timeout`, `unresponsive_timeout`, `both_disconnected_first_timer_expired`)
  - `triggerTurnId` (string)
  - `resolutionFinalizedAt` (timestamp)
  - `triggeredAt` (timestamp)
- **Validation Rules**:
  - If both participants are disconnected, loser is participant whose active turn timer expires first.
  - Timeout outcome finalizes match status to `completed`.

## Entity: TimeoutResultDeliveryRecord

- **Description**: Per-recipient delivery record for final timeout result dissemination to remaining players.
- **Fields**:
  - `deliveryRecordId` (string, unique)
  - `matchId` (string)
  - `timeoutOutcomeId` (string)
  - `recipientParticipantId` (string)
  - `resolutionFinalizedAt` (timestamp)
  - `deliveredAt` (timestamp)
  - `deliveryLatencyMs` (integer)
  - `deliveryStatus` (enum: `delivered`, `failed`)
- **Validation Rules**:
  - A `delivered` record MUST have `deliveryLatencyMs <= 2000`.
  - `deliveryLatencyMs` MUST equal elapsed milliseconds between `resolutionFinalizedAt` and `deliveredAt`.
  - Every remaining participant in the match MUST have one `TimeoutResultDeliveryRecord` for each timeout outcome.

## Entity: ConnectionStatusNotification

- **Description**: User-visible status event for opponent disconnect/reconnect lifecycle.
- **Fields**:
  - `notificationId` (string, unique)
  - `matchId` (string)
  - `viewerParticipantId` (string)
  - `subjectParticipantId` (string)
  - `statusType` (enum: `opponent_disconnected`, `opponent_reconnected`)
  - `emittedAt` (timestamp)
- **Validation Rules**:
  - Disconnect and reconnect events each generate explicit notification events for connected opponents.

## Entity: ReconnectReliabilitySample

- **Description**: Measurement sample used for SC-005 reconnect success target.
- **Fields**:
  - `sampleId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `attemptTimestamp` (timestamp)
  - `withinTimerWindow` (boolean)
  - `restoreSucceeded` (boolean)
  - `restoreLatencyMs` (integer, nullable)
- **Validation Rules**:
  - Only attempts with `withinTimerWindow=true` count toward SC-005 success-rate denominator.
  - Successful restore requires synchronized active participation state.

## Relationships

- `MatchSession` 1:N `PlayerParticipationState`.
- `MatchSession` 1:N `ReconnectAttempt`.
- `ReconnectAttempt` 1:0..1 `ResyncSnapshot` (required when result is `restored`).
- `MatchSession` 1:N `TimeoutOutcomeRecord` (terminal path should produce exactly one final record).
- `TimeoutOutcomeRecord` 1:N `TimeoutResultDeliveryRecord` (one record per remaining participant).
- `PlayerParticipationState` 1:N `ConnectionStatusNotification` (as subject and viewer perspectives).
- `ReconnectAttempt` 1:0..1 `ReconnectReliabilitySample` (for within-window attempts).

## State Transitions

### Participant lifecycle
- `connected -> disconnected` when explicit disconnect signal received.
- `connected -> unresponsive` when participant is inactive without explicit disconnect and timeout monitoring flags inaction.
- `disconnected|unresponsive -> rejoining` when reconnect attempt begins.
- `rejoining -> connected` after identity validation + resync snapshot publish.
- `disconnected|unresponsive|rejoining -> timeout_lost` when timer-driven timeout loss applies.

### Match lifecycle
- `active -> completed` on timeout loss finalization or normal end-state completion.
- Completed sessions do not accept reconnect restore.
- On timeout finalization, final-result dissemination records must be produced for remaining participants with `deliveryLatencyMs <= 2000`.

## Data Lifecycle Rules

- Connection, reconnect, notification, and timeout entities are session-domain runtime data.
- SQLite ownership for identity/profile data remains unchanged.
- Neo4j ownership for NHL graph validation remains unchanged.
