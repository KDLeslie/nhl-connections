# Data Model: Update ELO After Match Outcomes (UC-26)

## Entity: MatchRatingProcessingRequest

- **Description**: A match-scoped processing request created when an authoritative ranked result becomes eligible for ELO updates.
- **Fields**:
  - `processingRequestId` (string, unique)
  - `matchId` (string, unique per finalized result)
  - `authoritativeResultId` (string, unique)
  - `participantCount` (number, expected value `2`)
  - `matchStatusAtStart` (enum: `finalized_valid`, `invalidated`, `under_adjudication`)
  - `processingStatus` (enum: `pending_retrieval`, `calculating`, `pending_persistence`, `completed`, `held_for_adjudication`, `held_for_missing_rating_state`)
  - `triggeredAt` (timestamp)
  - `completedAt` (timestamp, nullable)
- **Validation Rules**:
  - `participantCount` must equal `2` for this iteration.
  - One finalized ranked result may have at most one active `MatchRatingProcessingRequest`.
  - `processingStatus=completed` is allowed only when every eligible participant has one final persisted rating outcome for that result.
  - Invalidated or adjudicated matches must not enter `completed` until the hold is resolved.

## Entity: ParticipantRatingState

- **Description**: The participant-specific rating condition evaluated before post-match delta calculation.
- **Fields**:
  - `participantRatingStateId` (string, unique)
  - `processingRequestId` (foreign key to `MatchRatingProcessingRequest`)
  - `participantAccountId` (string)
  - `participantRole` (enum: `registered_user`)
  - `ratingPolicyType` (enum: `standard`, `provisional`)
  - `currentEloRating` (number, nullable)
  - `stateAvailability` (enum: `available`, `missing`, `invalid`)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - Every ranked participant in the finalized result must have one `ParticipantRatingState` record.
  - `currentEloRating` is required when `stateAvailability=available`.
  - If any participant has `stateAvailability=missing` or `invalid`, the entire `MatchRatingProcessingRequest` must move to `held_for_missing_rating_state`.

## Entity: RatingDeltaComputation

- **Description**: The computed rating-change outcome for one participant in one finalized match result.
- **Fields**:
  - `ratingDeltaComputationId` (string, unique)
  - `processingRequestId` (foreign key to `MatchRatingProcessingRequest`)
  - `participantAccountId` (string)
  - `preMatchEloRating` (number)
  - `expectedOutcomeProfile` (string)
  - `actualOutcome` (enum: `win`, `loss`, `draw`, `adjudication_hold`)
  - `appliedPolicyType` (enum: `standard`, `provisional`)
  - `ratingDelta` (number, nullable)
  - `postMatchEloRating` (number, nullable)
  - `computationStatus` (enum: `calculated`, `withheld`, `pending_retry`, `finalized`)
  - `computedAt` (timestamp)
- **Validation Rules**:
  - `ratingDelta` and `postMatchEloRating` are required only when `computationStatus` is `calculated`, `pending_retry`, or `finalized`.
  - `appliedPolicyType` must match the participant's `ParticipantRatingState.ratingPolicyType`.
  - `actualOutcome=adjudication_hold` must not produce a finalized persisted rating change.

## Entity: MatchRatingPersistenceAttempt

- **Description**: A durable record of applying one participant's computed post-match rating to persistent storage.
- **Fields**:
  - `persistenceAttemptId` (string, unique)
  - `ratingDeltaComputationId` (foreign key to `RatingDeltaComputation`)
  - `attemptNumber` (integer)
  - `attemptStatus` (enum: `pending`, `persisted`, `failed_retryable`, `neutralized_after_invalidation`)
  - `attemptedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
- **Validation Rules**:
  - A given `ratingDeltaComputationId` may reach `persisted` at most once.
  - `failed_retryable` attempts must create or maintain a `RatingReconciliationItem`.
  - `neutralized_after_invalidation` is allowed only when the match entered adjudication after processing had already begun.

## Entity: RatingReconciliationItem

- **Description**: A recoverable pending work item for a match result that calculated correct deltas but could not yet complete final persistence.
- **Fields**:
  - `reconciliationItemId` (string, unique)
  - `processingRequestId` (foreign key to `MatchRatingProcessingRequest`)
  - `participantAccountId` (string)
  - `reconciliationStatus` (enum: `pending_retry`, `completed`, `canceled_for_adjudication`)
  - `pendingReason` (enum: `storage_failure`, `missing_rating_state`, `adjudication_hold`)
  - `nextRetryAt` (timestamp, nullable)
  - `createdAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
- **Validation Rules**:
  - Only `pendingReason=storage_failure` is retryable without an external state change.
  - `pendingReason=missing_rating_state` requires the entire match to remain non-final.
  - `completed` requires one final persisted rating outcome or one neutralized result after invalidation.
  - `canceled_for_adjudication` may occur only when the result is invalidated or remains under review.

## Entity: PostMatchRatingOutcome

- **Description**: The player-visible result of retrieving a participant's own post-match rating status for one ranked match.
- **Fields**:
  - `postMatchRatingOutcomeId` (string, unique)
  - `matchId` (string)
  - `requestingAccountId` (string)
  - `visibilityScope` (enum: `self_only`)
  - `outcomeStatus` (enum: `finalized`, `pending`, `under_adjudication`)
  - `pendingReason` (enum: `none`, `processing_not_started`, `persistence_retry`, `missing_rating_state`, `adjudication_hold`)
  - `ratingDelta` (number, nullable)
  - `updatedEloRating` (number, nullable)
  - `policyLabel` (enum: `standard`, `provisional`, `none`)
  - `messageCode` (enum: `NONE`, `RATING_PENDING`, `RATING_UNDER_REVIEW`)
  - `generatedAt` (timestamp)
- **Validation Rules**:
  - `ratingDelta` and `updatedEloRating` are required only when `outcomeStatus=finalized`.
  - `visibilityScope` must always be `self_only`.
  - `pendingReason` must be `none` only when `outcomeStatus=finalized`.
  - `pendingReason=processing_not_started`, `persistence_retry`, or `missing_rating_state` requires `outcomeStatus=pending`.
  - `pendingReason=adjudication_hold` requires `outcomeStatus=under_adjudication`.
  - `policyLabel=provisional` is required when the participant used provisional policy and the result is finalized.
  - No `PostMatchRatingOutcome` may expose another participant's rating delta or updated ELO.

## Entity: MatchRatingOperationalEvent

- **Description**: Reviewable operational event for adjudication holds, failed persistence, duplicate-application suppression, and missing-rating-state holds.
- **Fields**:
  - `eventId` (string, unique)
  - `matchId` (string)
  - `participantAccountId` (string, nullable)
  - `eventType` (enum: `adjudication_hold_started`, `persistence_retryable_failure`, `duplicate_application_suppressed`, `missing_rating_state_hold`, `mid_processing_invalidation_neutralized`)
  - `correlationProcessingRequestId` (string)
  - `occurredAt` (timestamp)
  - `metadata` (object, excludes secrets and credentials)
- **Validation Rules**:
  - Operational events must not expose secrets, tokens, or plaintext credentials.
  - `duplicate_application_suppressed` may occur only when one final applied rating update remains for the participant and match.
  - Operational events must not alter player-visible rating state by themselves.

## Relationships

- `MatchRatingProcessingRequest` -> `ParticipantRatingState`: one-to-many, one per each of the two participants in the finalized match for this iteration.
- `MatchRatingProcessingRequest` -> `RatingDeltaComputation`: one-to-many, one per eligible participant.
- `RatingDeltaComputation` -> `MatchRatingPersistenceAttempt`: one-to-many retry history until resolution.
- `MatchRatingProcessingRequest` -> `RatingReconciliationItem`: zero-to-many pending recovery items.
- `MatchRatingProcessingRequest` -> `PostMatchRatingOutcome`: one-to-many self-only player views for the participants in the match.
- `MatchRatingProcessingRequest` -> `MatchRatingOperationalEvent`: zero-to-many reviewable operational events.

## State Transitions

### Match Rating Processing Flow
- `pending_retrieval` -> `calculating`
- `pending_retrieval` -> `held_for_missing_rating_state`
- `calculating` -> `pending_persistence`
- `calculating` -> `held_for_adjudication`
- `pending_persistence` -> `completed`
- `pending_persistence` -> `held_for_adjudication`
- `held_for_missing_rating_state` -> `pending_retrieval`
- `held_for_adjudication` -> `pending_retrieval` when adjudication permits resumed processing

### Participant Persistence Flow
- `pending` -> `persisted`
- `pending` -> `failed_retryable`
- `persisted` -> `neutralized_after_invalidation`
- `failed_retryable` -> `pending` -> `persisted`

### Player-Visible Outcome Flow
- `pending` -> `finalized`
- `pending` -> `under_adjudication`
- `under_adjudication` -> `pending`
- `under_adjudication` -> `finalized`

## Data Lifecycle Rules

- Persistent ELO remains durable account/profile data owned by SQLite-backed identity/profile storage.
- Match-linked processing, computation, and reconciliation records exist to guarantee at-most-once application, traceability, and recoverable failure handling for UC-26.
- Player-visible post-match rating outcomes are derived views of the participant's own match result and do not independently own rating state.
- Operational events exist for review and diagnosis of holds, retries, and duplicate-suppression behavior; they do not mutate player-facing rating outcomes directly.
- Neo4j ownership remains outside this model and continues to own NHL teammate graph validation that informed the already-authoritative gameplay result.

## FR Traceability Annotations

- **FR-001 / FR-002 / FR-003 / FR-004 / FR-005 / FR-006**: `MatchRatingProcessingRequest`, `ParticipantRatingState`, and `RatingDeltaComputation` define the canonical flow from finalized result through participant-state retrieval, policy selection, delta calculation, and persistence.
- **FR-007 / FR-007a / FR-013**: `PostMatchRatingOutcome` defines self-only finalized and non-final player-visible outcomes, including retrieval before processing completes.
- **FR-008 / FR-008a / FR-009 / FR-009a**: `MatchRatingProcessingRequest`, `MatchRatingPersistenceAttempt`, and `RatingReconciliationItem` define adjudication hold, reversal-plus-neutralization after invalidation, non-final player outcomes, and resumed processing after adjudication resolution.
- **FR-010 / FR-010a / FR-011**: `MatchRatingPersistenceAttempt` and `RatingReconciliationItem` define retryable persistence-failure handling and prevent silent data loss while distinguishing retryable vs blocked non-final states.
- **FR-012 / FR-015**: `MatchRatingProcessingRequest` and `MatchRatingPersistenceAttempt` enforce at-most-once application and participant-only scope for the two-player match in scope.
- **FR-014 / FR-016**: `ParticipantRatingState`, `RatingReconciliationItem`, and `MatchRatingOperationalEvent` define whole-match hold on missing rating state plus operational review coverage without exposing secrets.
