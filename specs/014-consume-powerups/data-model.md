# Data Model: Consume Powerups on Use (UC-14)

## Entity: PowerupConsumptionAttempt

- **Description**: The authoritative runtime record for one participant-scoped powerup activation as it moves through finalization.
- **Fields**:
  - `consumptionAttemptId` (string, unique)
  - `activationRequestId` (string, unique per attempted use)
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `requestedAtServer` (timestamp)
  - `authoritativeStateVersionAtStart` (integer)
  - `finalizationState` (enum: `pending_verification`, `effect_applied_tentatively`, `consumed`, `rejected_no_uses`, `rejected_apply_validation`, `rolled_back_after_failure`)
- **Validation Rules**:
  - `activationRequestId` must be unique for the semantic use being finalized.
  - `finalizationState=consumed` or `rolled_back_after_failure` may be reached only once for a given `activationRequestId`.
  - `authoritativeStateVersionAtStart` is the authoritative baseline used to reject stale duplicate completion work.

## Entity: ParticipantPowerupInventoryState

- **Description**: The current authoritative remaining-use state for one participant's one in-match powerup.
- **Fields**:
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `remainingUses` (integer)
  - `lastFinalizedAttemptId` (string, nullable)
  - `lastUpdatedAt` (timestamp)
  - `visibleToParticipants` (boolean)
- **Validation Rules**:
  - `remainingUses` must be `>= 0`.
  - `lastFinalizedAttemptId` must not change more than once for the same accepted semantic use.
  - `remainingUses` decreases by exactly one only when the linked finalization outcome is `consumed`.

## Entity: PowerupConsumptionOutcome

- **Description**: The finalized accepted, rejected, or recovered result returned to players and other runtime services.
- **Fields**:
  - `consumptionOutcomeId` (string, unique)
  - `consumptionAttemptId` (foreign key to `PowerupConsumptionAttempt`)
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `outcomeType` (enum: `consumed`, `rejected_no_uses`, `rejected_apply_validation`, `rolled_back_after_failure`)
  - `remainingUsesBefore` (integer)
  - `remainingUsesAfter` (integer)
  - `playerMessage` (string)
  - `resolvedAt` (timestamp)
- **Validation Rules**:
  - `remainingUsesAfter = remainingUsesBefore - 1` only when `outcomeType=consumed`.
  - `remainingUsesAfter = remainingUsesBefore` for all rejection and rollback outcomes.
  - `outcomeType=rolled_back_after_failure` requires that the tentative effect is no longer in force.

## Entity: MatchPowerupLogEntry

- **Description**: The reviewable match-log entry for a successfully consumed powerup use.
- **Fields**:
  - `matchPowerupLogEntryId` (string, unique)
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `consumptionOutcomeId` (foreign key to `PowerupConsumptionOutcome`)
  - `remainingUsesAfter` (integer)
  - `loggedAt` (timestamp)
- **Validation Rules**:
  - A log entry exists only when `outcomeType=consumed`.
  - Each consumed outcome maps to exactly one match-log entry.

## Entity: PowerupRecoveryIncident

- **Description**: The operational and match-review record created when a tentative effect must be rolled back because finalization failed after application.
- **Fields**:
  - `recoveryIncidentId` (string, unique)
  - `consumptionAttemptId` (foreign key to `PowerupConsumptionAttempt`)
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `failureStage` (enum: `post_effect_pre_decrement`, `post_decrement_pre_log`, `post_log_pre_publish`)
  - `recoveryAction` (enum: `rollback_effect`)
  - `incidentLifecycleState` (enum: `open`, `rollback_completed`, `alert_dispatched`, `acknowledged`)
  - `alertStatus` (enum: `pending_dispatch`, `dispatched`, `acknowledged`)
  - `resolvedAt` (timestamp)
- **Validation Rules**:
  - `recoveryAction` is always `rollback_effect` for UC-14.
  - `incidentLifecycleState=alert_dispatched` requires `alertStatus=dispatched`.
  - `alertStatus` must reach at least `dispatched` before the incident is considered fully handled.
  - Every supported `failureStage` must converge to `rolled_back_after_failure` with the linked outcome leaving `remainingUsesAfter = remainingUsesBefore`.
  - The linked attempt must finalize as `rolled_back_after_failure`.

## Entity: PowerupCountBroadcast

- **Description**: The participant-visible live update describing the current authoritative inventory outcome after successful consumption or rollback recovery.
- **Fields**:
  - `matchId` (string)
  - `consumptionOutcomeId` (foreign key to `PowerupConsumptionOutcome`)
  - `stateVersion` (integer)
  - `affectedParticipantIds` (array of strings)
  - `broadcastType` (enum: `inventory_consumed`, `inventory_rollback_recovery`)
  - `remainingUsesCurrent` (integer)
  - `dispatchedAt` (timestamp)
- **Validation Rules**:
  - `broadcastType=inventory_consumed` only when the linked outcome is `consumed`.
  - `broadcastType=inventory_rollback_recovery` only when the linked outcome is `rolled_back_after_failure`.
  - Participants must never accept a broadcast for an older `stateVersion` after a newer one is already applied.

## Entity: ConsumptionIdempotencyGuard

- **Description**: The authoritative exact-once guard that prevents duplicate decrement for the same accepted powerup use.
- **Fields**:
  - `guardKey` (string, unique; derived from authoritative activation/finalization identity)
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `finalizedOutcomeId` (string)
  - `createdAt` (timestamp)
- **Validation Rules**:
  - A second finalize attempt with the same `guardKey` must reuse the recorded outcome and must not decrement inventory again.
  - `finalizedOutcomeId` is immutable once written.

## Relationships

- `PowerupConsumptionAttempt` -> `PowerupConsumptionOutcome`: one-to-one final outcome for each semantic use attempt.
- `PowerupConsumptionOutcome` -> `ParticipantPowerupInventoryState`: one inventory state update when the outcome is finalized.
- `PowerupConsumptionOutcome` -> `MatchPowerupLogEntry`: one-to-one only for consumed outcomes.
- `PowerupConsumptionAttempt` -> `PowerupRecoveryIncident`: zero-or-one when rollback recovery is required.
- `PowerupConsumptionOutcome` -> `PowerupCountBroadcast`: one-to-one participant-visible broadcast describing the current authoritative count outcome.
- `ConsumptionIdempotencyGuard` references the finalized outcome that owns the one allowed decrement for a semantic use.
- `ParticipantPowerupInventoryState` plus `PowerupCountBroadcast` own the participant-visible inventory outcome for review and synchronization purposes.
- `MatchPowerupLogEntry` owns the reviewable successful-consumption outcome for match history.
- `PowerupRecoveryIncident` owns the recovery and operator-alert outcome for post-application finalization failure.

## State Transitions

### Consumption Finalization Flow
- `pending_verification` -> `rejected_no_uses`
- `pending_verification` -> `rejected_apply_validation`
- `pending_verification` -> `effect_applied_tentatively`
- `effect_applied_tentatively` -> `consumed`
- `effect_applied_tentatively` -> `rolled_back_after_failure`

### Recovery Flow
- `effect_applied_tentatively` -> `open`
- `open` -> `rollback_completed`
- `rollback_completed` -> `alert_dispatched`
- `alert_dispatched` -> `acknowledged`
- `post_effect_pre_decrement`, `post_decrement_pre_log`, and `post_log_pre_publish` all converge through this rollback path rather than creating different final recovery outcomes

### Duplicate Delivery / Retry Flow
- `first_finalize_attempt` -> `idempotency_guard_written`
- `duplicate_finalize_attempt` -> `existing_outcome_reused`
- `existing_outcome_reused` -> `no_additional_decrement`

## Data Lifecycle Rules

- Consumption attempts, outcomes, broadcasts, and recovery incidents are match-scoped runtime records.
- Match-log entries are reviewable artifacts tied to the match lifecycle and are created only for successfully consumed uses.
- Idempotency guards persist for at least the active match lifetime so duplicate delivery or reconnect retry cannot double-consume inventory.
- SQLite ownership remains outside this model and continues to own account/profile/identity data.
- Neo4j ownership remains outside this model and continues to own NHL relationship data used by earlier gameplay validation rules.
