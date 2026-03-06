# Data Model: Use Powerups During a Match (UC-13)

## Entity: MatchPowerupActivationRequest

- **Description**: A participant-scoped request to activate a specific powerup during an active multiplayer match.
- **Fields**:
  - `activationRequestId` (string, unique)
  - `matchId` (string, match-scoped identifier)
  - `participantId` (string)
  - `powerupId` (string)
  - `submittedAtServer` (timestamp)
  - `requestedTarget` (object, nullable)
  - `requiresGraphValidation` (boolean)
  - `requestSource` (enum: `live_match_ui`, `reconnect_retry`)
- **Validation Rules**:
  - Request is valid only when the caller is an active match participant.
  - `requestedTarget` is required only for powerups whose rules require targeting.
  - `requiresGraphValidation=true` only when the powerup’s effect or target rules depend on NHL relationship data.
  - `submittedAtServer` is the authoritative ordering field for nearly simultaneous conflicting requests.

## Entity: InMatchPowerupAvailability

- **Description**: The current authoritative availability state for a participant’s powerup within an active match.
- **Fields**:
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `requiresTarget` (boolean)
  - `requiresGraphValidation` (boolean)
  - `availabilityState` (enum: `usable`, `no_uses_remaining`, `timing_blocked`, `match_state_blocked`, `target_required`, `target_invalid`)
  - `remainingUses` (integer)
  - `defaultTimingWindowApplies` (boolean)
  - `lastEvaluatedAt` (timestamp)
- **Validation Rules**:
  - `remainingUses` must be `>= 0`.
  - `requiresTarget=true` must be visible to the participant before submission.
  - `requiresGraphValidation=true` must be visible to the participant before submission when NHL relationship validation is part of the powerup rule.
  - `defaultTimingWindowApplies=true` only when the powerup has no custom timing override.
  - `availabilityState=no_uses_remaining` requires `remainingUses=0`.

## Entity: PowerupTimingWindow

- **Description**: The active timing rule context used to determine whether a powerup may be activated at the current moment.
- **Fields**:
  - `matchId` (string)
  - `participantId` (string)
  - `powerupId` (string)
  - `windowType` (enum: `default_active_turn`, `custom_powerup_window`)
  - `turnOwnerParticipantId` (string)
  - `timerRemainingMs` (integer)
  - `windowOpen` (boolean)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `windowType=default_active_turn` means the requesting participant must be the current turn owner and the turn timer must not have expired.
  - `windowOpen=false` blocks activation even if the powerup still has remaining uses.

## Entity: PowerupTargetEvaluation

- **Description**: The authoritative validation result for a targeted powerup request.
- **Fields**:
  - `activationRequestId` (foreign key to `MatchPowerupActivationRequest`)
  - `targetRequired` (boolean)
  - `targetValid` (boolean)
  - `failureReason` (enum: `target_missing`, `target_invalid_for_match_state`, `target_not_required`, `none`)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `failureReason=none` only when the request satisfies the targeting rules for the selected powerup.
  - `target_not_required` is informational and must not itself reject an otherwise valid untargeted request.
  - If the associated request has `requiresGraphValidation=true`, target validity also depends on canonical NHL relationship rules.

## Entity: PowerupActivationOutcome

- **Description**: The authoritative accepted or rejected result of an activation request.
- **Fields**:
  - `activationOutcomeId` (string, unique)
  - `activationRequestId` (foreign key to `MatchPowerupActivationRequest`)
  - `matchId` (string)
  - `participantId` (string)
  - `outcome` (enum: `accepted`, `rejected_no_uses`, `rejected_timing`, `rejected_target`, `rejected_match_state`, `rejected_conflict`)
  - `appliedStateVersion` (integer, nullable)
  - `playerMessage` (string)
  - `resolvedAt` (timestamp)
- **Validation Rules**:
  - `appliedStateVersion` is present only when `outcome=accepted`.
  - Rejected outcomes must leave match state unchanged for that request.
  - `rejected_conflict` applies only when a previously received valid request already won authoritative resolution.

## Entity: AuthoritativePowerupStateChange

- **Description**: The authoritative match-state change produced by a successful powerup activation.
- **Fields**:
  - `matchId` (string)
  - `stateVersion` (integer, monotonic)
  - `triggeringActivationOutcomeId` (foreign key to `PowerupActivationOutcome`)
  - `affectedParticipantIds` (array of strings)
  - `effectSummary` (string)
  - `createdAt` (timestamp)
- **Validation Rules**:
  - `stateVersion` increments exactly once for every accepted activation in UC-13.
  - All affected participants must converge on the same `stateVersion`.

## Entity: PowerupSyncRetention

- **Description**: Retained synchronization state used to resynchronize affected clients that miss the live update.
- **Fields**:
  - `matchId` (string)
  - `stateVersion` (integer)
  - `snapshotAvailable` (boolean)
  - `retainedForParticipantIds` (array of strings)
  - `retainedAt` (timestamp)
  - `expiresAt` (timestamp or match-end marker)
- **Validation Rules**:
  - `snapshotAvailable=true` is required before a reconnecting client can resume from the retained state.
  - Retained sync state remains available until the reconnect boundary for the live match ends.

## Entity: ParticipantRealtimeState

- **Description**: The live connection and resynchronization state of a participant affected by powerup activation outcomes.
- **Fields**:
  - `matchId` (string)
  - `participantId` (string)
  - `connectionState` (enum: `connected`, `temporarily_disconnected`, `reconnected`)
  - `lastDeliveredStateVersion` (integer)
  - `resyncRequired` (boolean)
  - `lastConnectionChangeAt` (timestamp)
- **Validation Rules**:
  - `resyncRequired=true` whenever a participant disconnects before receiving the latest authoritative state.
  - `lastDeliveredStateVersion` must never move backward.

## Relationships

- `MatchPowerupActivationRequest` -> `PowerupTargetEvaluation`: one-to-one evaluation for targeted validation.
- `MatchPowerupActivationRequest` -> `PowerupActivationOutcome`: one-to-one authoritative outcome.
- `PowerupActivationOutcome` -> `AuthoritativePowerupStateChange`: one-to-one when the request is accepted.
- `AuthoritativePowerupStateChange` -> `PowerupSyncRetention`: one-to-one retained snapshot for reconnect handling.
- `ParticipantRealtimeState` references `PowerupSyncRetention` indirectly through `matchId` and `stateVersion`.
- `InMatchPowerupAvailability` and `PowerupTimingWindow` are evaluated from the current match state for each request.

## State Transitions

### Activation Request Flow
- `submitted` -> `availability_evaluated`
- `availability_evaluated` -> `timing_evaluated`
- `timing_evaluated` -> `target_evaluated`
- `target_evaluated` -> `accepted` or one of `rejected_no_uses`, `rejected_timing`, `rejected_target`, `rejected_match_state`
- `accepted` -> `authoritative_state_changed`

### Conflict Resolution Flow
- `submitted` -> `valid_candidate`
- `valid_candidate` -> `accepted` when first valid server-received request for the conflict set
- `valid_candidate` -> `rejected_conflict` when a prior valid request already changed state

### Reconnect Synchronization Flow
- `connected` -> `temporarily_disconnected`
- `temporarily_disconnected` -> `resync_required`
- `resync_required` -> `reconnected` after latest authoritative snapshot is delivered
- `reconnected` -> `connected` when current state is fully applied and in sync

## Data Lifecycle Rules

- Activation requests and outcomes are match-scoped runtime records.
- Retained synchronization state is transient and exists only to resynchronize reconnecting affected clients.
- SQLite ownership remains outside this model and continues to own account/profile/identity data.
- Neo4j ownership remains outside this model and continues to own NHL relationship data used by gameplay validation rules.
