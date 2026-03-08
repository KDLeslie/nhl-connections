# Data Model: Display Clear Feedback for Powerup Usage (UC-15)

## Entity: PowerupFeedbackOutcome

- **Description**: The authoritative runtime record describing one successful powerup use and the player-visible meaning of its resulting state change.
- **Fields**:
  - `feedbackOutcomeId` (string, unique)
  - `matchId` (string)
  - `activationRequestId` (string, unique per successful powerup use)
  - `initiatingParticipantId` (string)
  - `powerupId` (string)
  - `outcomeType` (enum: `full_effect`, `partial_effect`, `fallback_recovered`)
  - `headlineMessage` (string)
  - `effectSummary` (string)
  - `authoritativeStateVersion` (integer)
  - `createdAt` (timestamp)
- **Validation Rules**:
  - One successful activation request maps to exactly one `feedbackOutcomeId`.
  - `authoritativeStateVersion` must increase monotonically for accepted match outcomes.
  - `outcomeType=partial_effect` requires linked partial-effect detail.

## Entity: PartialEffectDetail

- **Description**: The explicit explanation of what portion of an intended powerup effect applied and what portion did not.
- **Fields**:
  - `feedbackOutcomeId` (foreign key to `PowerupFeedbackOutcome`)
  - `appliedEffects` (array of strings)
  - `unappliedEffects` (array of strings)
  - `constraintReason` (string)
  - `displayVariant` (enum: `partial_effect`)
- **Validation Rules**:
  - `appliedEffects` must contain at least one item for a partial effect.
  - `unappliedEffects` must contain at least one item for a partial effect.
  - `displayVariant` must remain `partial_effect` for all linked rows.

## Entity: FeedbackDeliveryRecord

- **Description**: The participant-targeted runtime delivery record for a powerup feedback outcome.
- **Fields**:
  - `deliveryRecordId` (string, unique)
  - `feedbackOutcomeId` (foreign key to `PowerupFeedbackOutcome`)
  - `recipientParticipantId` (string)
  - `recipientRoleInOutcome` (enum: `initiating_player`, `directly_affected_participant`, `state_only_participant`)
  - `deliveryMode` (enum: `live_explicit_message`, `live_state_only`, `reconnect_summary`)
  - `deliveryStatus` (enum: `pending`, `delivered`, `missed_due_to_disconnect`, `replaced_by_reconnect_summary`)
  - `deliveredAt` (timestamp, nullable)
- **Validation Rules**:
  - `deliveryMode=live_explicit_message` is allowed only for `initiating_player` and `directly_affected_participant`.
  - `recipientRoleInOutcome=state_only_participant` must never receive `live_explicit_message`.
  - A `missed_due_to_disconnect` record must later transition to `replaced_by_reconnect_summary` or remain reviewable as missed.

## Entity: ReconnectFeedbackSummary

- **Description**: The reconnect-time authoritative summary shown when a participant missed the original live feedback delivery.
- **Fields**:
  - `reconnectSummaryId` (string, unique)
  - `feedbackOutcomeId` (foreign key to `PowerupFeedbackOutcome`)
  - `recipientParticipantId` (string)
  - `summaryMessage` (string)
  - `authoritativeStateVersion` (integer)
  - `publishedAt` (timestamp)
- **Validation Rules**:
  - One participant receives at most one reconnect summary for the same `feedbackOutcomeId`.
  - `authoritativeStateVersion` must match or exceed the linked feedback outcome version.
  - A reconnect summary may exist only if the participant missed the live explicit message due to disconnect.

## Entity: PowerupHistoryEntry

- **Description**: The reviewable in-match history record of a successful powerup feedback outcome.
- **Fields**:
  - `historyEntryId` (string, unique)
  - `matchId` (string)
  - `feedbackOutcomeId` (foreign key to `PowerupFeedbackOutcome`)
  - `initiatingParticipantId` (string)
  - `powerupId` (string)
  - `historySummary` (string)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - Each feedback outcome maps to exactly one history entry.
  - `historySummary` must remain consistent with the linked headline/effect summary.
  - `historySummary` must preserve the same final authoritative meaning as any reconnect summary later shown for the same feedback outcome.

## Entity: FallbackRecoveryRecord

- **Description**: The runtime record created when a client cannot safely render a structured powerup feedback payload and must recover through fallback notice plus authoritative refresh.
- **Fields**:
  - `fallbackRecoveryId` (string, unique)
  - `feedbackOutcomeId` (foreign key to `PowerupFeedbackOutcome`)
  - `recipientParticipantId` (string)
  - `failureReason` (enum: `malformed_payload`, `incomplete_payload`)
  - `fallbackNoticeText` (string)
  - `correctedSummaryMessage` (string, nullable)
  - `stalePresentationCleared` (boolean)
  - `refreshStatus` (enum: `pending`, `requested`, `reconciled`)
  - `reconciledStateVersion` (integer, nullable)
  - `recoveredAt` (timestamp, nullable)
- **Validation Rules**:
  - `refreshStatus=reconciled` requires `reconciledStateVersion`.
  - `refreshStatus=reconciled` requires `stalePresentationCleared=true`.
  - If fallback recovery occurs after the client held stale or unusable feedback, `correctedSummaryMessage` must describe the corrected authoritative current-state details for that outcome.
  - A fallback recovery must preserve the linked feedback outcome as reviewable even if the original payload could not be rendered.

## Entity: AffectedMatchViewProjection

- **Description**: The authoritative projection of the live match fields that must align with the powerup feedback outcome.
- **Fields**:
  - `feedbackOutcomeId` (foreign key to `PowerupFeedbackOutcome`)
  - `timerStateChanged` (boolean)
  - `turnStateChanged` (boolean)
  - `chainStateChanged` (boolean)
  - `availableActionsChanged` (boolean)
  - `historyChanged` (boolean)
  - `projectedStateVersion` (integer)
- **Validation Rules**:
  - At least one changed field flag must be `true` for each linked successful feedback outcome.
  - `projectedStateVersion` must equal the linked `authoritativeStateVersion`.

## Relationships

- `PowerupFeedbackOutcome` -> `PartialEffectDetail`: zero-or-one, present only for partial effects.
- `PowerupFeedbackOutcome` -> `FeedbackDeliveryRecord`: one-to-many across initiating, directly affected, and state-only participants.
- `PowerupFeedbackOutcome` -> `ReconnectFeedbackSummary`: zero-or-many, one per reconnecting participant who missed live delivery.
- `PowerupFeedbackOutcome` -> `PowerupHistoryEntry`: one-to-one reviewable history record.
- `PowerupFeedbackOutcome` -> `FallbackRecoveryRecord`: zero-or-many, one per recipient needing malformed-payload recovery.
- `PowerupFeedbackOutcome` -> `AffectedMatchViewProjection`: one-to-one authoritative view projection for the resulting state changes.

## State Transitions

### Feedback Delivery Flow
- `pending` -> `delivered`
- `pending` -> `missed_due_to_disconnect`
- `missed_due_to_disconnect` -> `replaced_by_reconnect_summary`

### Fallback Recovery Flow
- `pending` -> `requested`
- `requested` -> `reconciled`

### Outcome Classification Flow
- `full_effect`
- `partial_effect`
- `fallback_recovered`

## Data Lifecycle Rules

- Feedback outcomes, delivery records, reconnect summaries, fallback recoveries, and view projections are match-scoped runtime records.
- History entries remain reviewable for the active match and any existing post-match review surface that already consumes match history.
- SQLite ownership remains outside this model and continues to own account/profile/social/leaderboard data.
- Neo4j ownership remains outside this model and continues to own NHL relationship and validation data used by earlier gameplay logic.
