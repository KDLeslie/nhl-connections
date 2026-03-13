# Data Model: Update Matches in Real Time (UC-40)

## Entity: MatchSession

- **Description**: Active multiplayer match context that tracks authoritative state distribution and participant lifecycle.
- **Fields**:
  - `matchId` (string, unique)
  - `status` (enum: `forming`, `active`, `paused`, `completed`, `cancelled`)
  - `startedAt` (timestamp)
  - `lastStateVersion` (integer)
  - `batchWindowMs` (integer, fixed: 100)
  - `serverAvailability` (enum: `available`, `temporarily_unavailable`, `recovering`)
  - `expectedLoadClass` (enum: `normal_expected`, `outside_expected`)
- **Validation Rules**:
  - `batchWindowMs` must equal `100` for this feature scope.
  - `normal_expected` reflects 2-8 participants per match and up to 100 concurrent active matches.
  - Live updates and state-changing actions only process when `serverAvailability=available`.

## Entity: AuthoritativeMatchState

- **Description**: Canonical server-approved match state snapshot used for broadcast and resynchronization.
- **Fields**:
  - `matchId` (foreign key to `MatchSession`)
  - `stateVersion` (integer, monotonic)
  - `turnOwnerParticipantId` (string)
  - `phase` (string)
  - `timerRemainingMs` (integer)
  - `scores` (object)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - `stateVersion` increments exactly once per accepted authoritative transition.
  - Clients must never apply a lower `stateVersion` after a higher version was accepted.

## Entity: LiveUpdateEvent

- **Description**: Broadcast payload carrying one or more authoritative updates to connected participants.
- **Fields**:
  - `eventId` (string, unique)
  - `matchId` (foreign key to `MatchSession`)
  - `fromVersion` (integer)
  - `toVersion` (integer)
  - `batched` (boolean)
  - `dispatchedAt` (timestamp)
- **Validation Rules**:
  - `toVersion >= fromVersion`.
  - Batched events represent updates collected within the fixed 100 ms window.

## Entity: ParticipantConnectionState

- **Description**: Per-player live connectivity and rejoin eligibility state for an active match.
- **Fields**:
  - `matchId` (foreign key to `MatchSession`)
  - `participantId` (string)
  - `connectionState` (enum: `connected`, `disconnected`, `rejoining`, `unresponsive`)
  - `canRejoin` (boolean)
  - `timerLossApplied` (boolean)
  - `lastSeenAt` (timestamp)
- **Validation Rules**:
  - `canRejoin=true` only when `timerLossApplied=false`.
  - Once `timerLossApplied=true`, rejoin cannot reverse the applied outcome.

## Entity: ActionValidityEvaluation

- **Description**: Explicit receive-time validity evaluation record for each submitted state-changing action.
- **Fields**:
  - `evaluationId` (string, unique)
  - `actionId` (foreign key to `ClientActionSubmission`)
  - `turnOwnershipValid` (boolean)
  - `timerStateEligible` (boolean)
  - `sessionValid` (boolean)
  - `gameplayRuleValid` (boolean)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - An action is `valid` only when all four criteria are `true`.
  - Invalid actions must record which criterion failed.

## Entity: ClientActionSubmission

- **Description**: Requested state-changing action submitted by a participant.
- **Fields**:
  - `actionId` (string, unique)
  - `matchId` (foreign key to `MatchSession`)
  - `participantId` (string)
  - `submittedAtServer` (timestamp)
  - `validity` (enum: `valid`, `invalid`)
  - `disposition` (enum: `accepted`, `rejected_conflict`, `rejected_unavailable`, `rejected_invalid`, `rejected_out_of_turn`, `rejected_replay`, `rejected_suspicious`)
  - `validityFailureReason` (string, nullable)
- **Validation Rules**:
  - Validity is determined by `ActionValidityEvaluation` criteria at receive time.
  - Conflicting simultaneous valid submissions resolve by first valid `submittedAtServer` order.
  - If `serverAvailability!=available`, disposition must be `rejected_unavailable` with explicit retry-after-recovery guidance.

## Entity: ConflictResolutionOutcome

- **Description**: Deterministic outcome record for a conflict set of incompatible actions.
- **Fields**:
  - `outcomeId` (string, unique)
  - `matchId` (foreign key to `MatchSession`)
  - `winningActionId` (foreign key to `ClientActionSubmission`)
  - `losingActionIds` (array of `ClientActionSubmission` ids)
  - `resolvedAt` (timestamp)
  - `resolutionRule` (string, fixed: `first_valid_server_received`)
- **Validation Rules**:
  - Exactly one winning action per conflict set.
  - All losing actions are non-winning and communicated to submitters.

## Entity: MatchOperationalSignal

- **Description**: Operational event for reliability and ordering analysis.
- **Fields**:
  - `signalId` (string, unique)
  - `matchId` (foreign key to `MatchSession`)
  - `signalType` (enum: `ordering_anomaly`, `resync_delay`, `outage_action_rejection`)
  - `recordedAt` (timestamp)
  - `value` (number or string)
- **Validation Rules**:
  - Signals must be emitted for all detected ordering anomalies.
  - Resynchronization delay signals must be measurable for percentile reporting.
  - Outage action rejections must be captured with reason and retry-condition context.

## Entity: ReliabilityPolicyProfile

- **Description**: Quantified reliability policy values used for degraded-network evaluation.
- **Fields**:
  - `policyId` (string, unique)
  - `degradationWindowMinutes` (integer, fixed: 5)
  - `resyncTargetSeconds` (integer, fixed: 10)
  - `requiredComplianceRatePercent` (integer, fixed: 95)
  - `authoritativeConsistencyRequiredPercent` (integer, fixed: 100)
- **Validation Rules**:
  - Values are fixed for UC-40 and must align with FR-017 and SC-006.

## Entity: MatchReliabilityReview

- **Description**: Post-match summary record used to evaluate FR-017 compliance.
- **Fields**:
  - `reviewId` (string, unique)
  - `matchId` (foreign key to `MatchSession`)
  - `policyId` (foreign key to `ReliabilityPolicyProfile`)
  - `degradedIntervalObservedMinutes` (number)
  - `resyncWithinTargetRatePercent` (number)
  - `authoritativeConsistencyRatePercent` (number)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - Compliance is achieved when `resyncWithinTargetRatePercent >= 95` and `authoritativeConsistencyRatePercent = 100` for the 5-minute degraded interval class.

## Relationships

- `MatchSession` -> `AuthoritativeMatchState`: one-to-many version history.
- `MatchSession` -> `LiveUpdateEvent`: one-to-many dispatch events.
- `MatchSession` -> `ParticipantConnectionState`: one-to-many participant records.
- `MatchSession` -> `ClientActionSubmission`: one-to-many action submissions.
- `ClientActionSubmission` -> `ActionValidityEvaluation`: one-to-one receive-time validity evaluation.
- `ConflictResolutionOutcome` references multiple `ClientActionSubmission` records for a single match.
- `MatchSession` -> `MatchOperationalSignal`: one-to-many operational events.
- `ReliabilityPolicyProfile` -> `MatchReliabilityReview`: one-to-many review outcomes.
- `MatchSession` -> `MatchReliabilityReview`: one-to-many post-match reliability reviews.

## State Transitions

### Update Propagation Flow
- `state_changed` -> `batched_or_immediate_dispatch` -> `client_applied`
- `client_applied` -> `consistent_with_authoritative_state`
- `late_or_stale_update_received` -> `ignored_by_version_guard`

### Outage and Recovery Flow
- `available` -> `temporarily_unavailable` (actions rejected with explicit reason/retry condition)
- `temporarily_unavailable` -> `recovering` (clients reconnect/resubscribe)
- `recovering` -> `available` (resync + normal propagation restored)

### Disconnection and Rejoin Flow
- `connected -> disconnected|unresponsive`
- `disconnected|unresponsive -> rejoining`
- `rejoining -> connected` after authoritative resync
- `disconnected|unresponsive|rejoining -> timer_loss_applied` (if gameplay timer expires)

## Data Lifecycle Rules

- Authoritative state versions are monotonic for each match session.
- Live update events are transient session-domain records used for synchronization.
- Conflict outcomes and rejected-action dispositions remain auditable for match integrity review.
- Operational signals and reliability review summaries remain queryable for post-match review and FR-017 compliance checks.
- Identity/profile ownership remains outside this model (SQLite), and NHL graph ownership remains outside this model (Neo4j).
