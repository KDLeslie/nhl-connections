# Data Model: Prevent Duplicate Player Submissions (UC-45)

## Entity: SubmissionAttempt

- **Description**: A player submission attempt in an active match turn, including acceptance/rejection/cancel outcomes.
- **Fields**:
  - `submissionId` (string, unique)
  - `matchId` (string)
  - `turnId` (string)
  - `participantId` (string)
  - `submittedText` (string)
  - `canonicalPlayerId` (string, nullable until resolved)
  - `finalizedAt` (timestamp, nullable)
  - `status` (enum: `pending`, `accepted`, `rejected_duplicate`, `rejected_unavailable`, `canceled`)
- **Validation Rules**:
  - A finalized submission has exactly one terminal status.
  - `canceled` submissions do not execute duplicate-check evaluation.

## Entity: MatchUsedPlayerReservation

- **Description**: Match-wide reservation record for canonical players accepted in session scope.
- **Fields**:
  - `matchId` (string)
  - `canonicalPlayerId` (string)
  - `reservedBySubmissionId` (string)
  - `reservedByParticipantId` (string)
  - `serverAcceptedAt` (timestamp)
- **Validation Rules**:
  - Uniqueness key is (`matchId`, `canonicalPlayerId`).
  - Reservation set is shared across all participants in multiplayer sessions.

## Entity: ConflictPrecedencePolicy

- **Description**: Normative deterministic conflict policy for FR-015 when competing submissions target the same canonical player.
- **Fields**:
  - `policyId` (string, unique)
  - `primaryOrderingField` (enum, fixed: `serverAcceptedAt`)
  - `secondaryTieBreakerField` (enum, fixed: `submissionId_lexicographic_ascending`)
  - `appliesWhen` (enum, fixed: `same_match_same_canonical_player_near_simultaneous`)
- **Validation Rules**:
  - Winner is selected by earliest `serverAcceptedAt`.
  - If `serverAcceptedAt` ties at timestamp granularity, lexicographically smaller `submissionId` wins.
  - All losing contenders transition to `rejected_duplicate`.

## Entity: ConflictResolutionRecord

- **Description**: Auditable outcome record for near-simultaneous duplicate conflicts.
- **Fields**:
  - `conflictId` (string, unique)
  - `matchId` (string)
  - `canonicalPlayerId` (string)
  - `contendingSubmissionIds` (array of string)
  - `winningSubmissionId` (string)
  - `winningServerAcceptedAt` (timestamp)
  - `tieBreakApplied` (boolean)
  - `tieBreakField` (string, nullable)
  - `resolvedAt` (timestamp)
- **Validation Rules**:
  - Exactly one winner per conflict.
  - `tieBreakApplied=true` only when `serverAcceptedAt` granularity ties occur.

## Entity: DuplicateValidationOutcome

- **Description**: Authoritative decision for duplicate validation processing.
- **Fields**:
  - `outcomeId` (string, unique)
  - `submissionId` (string, unique)
  - `outcome` (enum: `accepted`, `duplicate_rejected`, `unavailable_rejected`, `canceled`)
  - `stateChanged` (boolean)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `stateChanged=true` only when outcome is `accepted`.
  - Rejected outcomes preserve turn/progress continuity.

## Entity: UnavailableGuidancePayload

- **Description**: Structured guidance content required for FR-016 when duplicate-check dependencies are unavailable.
- **Fields**:
  - `submissionId` (string, unique)
  - `reasonCode` (enum, fixed: `duplicate_check_temporarily_unavailable`)
  - `reasonText` (string)
  - `nextStepCode` (enum, fixed: `retry_now`)
  - `nextStepText` (string)
  - `stateExpectationCode` (enum, fixed: `match_progress_unchanged`)
  - `stateExpectationText` (string)
  - `retryMode` (enum, fixed: `manual_retry_allowed`)
- **Validation Rules**:
  - All three guidance components (reason, immediate next step, unchanged-state expectation) are mandatory in one payload.
  - Payload is required for every `unavailable_rejected` outcome.

## Entity: DependencyPolicy

- **Description**: Explicit dependency and fallback policy coverage for D-001, D-002, D-003.
- **Fields**:
  - `policyId` (string, unique)
  - `canonicalIdentityDependencyRequired` (boolean, fixed: true)
  - `usedPlayerRecordDependencyRequired` (boolean, fixed: true)
  - `fallbackPolicy` (enum, fixed: `fail_closed_reject_submission`)
  - `fallbackTriggerCondition` (enum, fixed: `any_required_dependency_unavailable`)
- **Validation Rules**:
  - If canonical identity dependency is unavailable, fallback must execute.
  - If used-player record dependency is unavailable, fallback must execute.
  - Fallback output must include `UnavailableGuidancePayload`.

## Entity: DependencyEvaluationRecord

- **Description**: Per-submission evaluation record of dependency availability and applied fallback decisions.
- **Fields**:
  - `recordId` (string, unique)
  - `submissionId` (string)
  - `canonicalIdentityDependencyStatus` (enum: `available`, `unavailable`)
  - `usedPlayerRecordDependencyStatus` (enum: `available`, `unavailable`)
  - `fallbackApplied` (boolean)
  - `fallbackReason` (string, nullable)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - `fallbackApplied=true` when either dependency status is `unavailable`.
  - `fallbackApplied=false` only when both dependency statuses are `available`.

## Entity: MatchProgressSnapshot

- **Description**: Authoritative progression snapshot used to verify unchanged-state guarantees for rejected/canceled submissions.
- **Fields**:
  - `matchId` (string)
  - `turnId` (string)
  - `currentPlayerContext` (string)
  - `chainStateHash` (string)
  - `scoreStateHash` (string)
  - `capturedAt` (timestamp)
- **Validation Rules**:
  - Rejected and canceled outcomes require equivalent before/after progression fields.

## Relationships

- `SubmissionAttempt` 1:1 `DuplicateValidationOutcome`.
- `SubmissionAttempt` 1:0..1 `UnavailableGuidancePayload` (required when unavailable rejected).
- `SubmissionAttempt` 1:1 `DependencyEvaluationRecord`.
- `ConflictPrecedencePolicy` governs `ConflictResolutionRecord` decisions.
- `SubmissionAttempt` (accepted) creates one `MatchUsedPlayerReservation`.
- `SubmissionAttempt` links to `MatchProgressSnapshot` checkpoints for unchanged-state verification.

## State Transitions

### Submission lifecycle
- `pending -> accepted` when dependencies are available and canonical player is not reserved.
- `pending -> rejected_duplicate` when canonical player already reserved (including conflict losers by FR-015 policy).
- `pending -> rejected_unavailable` when dependency fallback trigger condition is met.
- `pending -> canceled` on pre-finalize cancellation.

### Conflict resolution lifecycle
- Competing submissions enter conflict set for same canonical player.
- Winner determined by `serverAcceptedAt` then `submissionId` lexicographic tie-break.
- Winner transitions to `accepted`; all others transition to `rejected_duplicate`.

### Dependency-fallback lifecycle
- Evaluate dependency statuses (`canonicalIdentity`, `usedPlayerRecord`).
- If any unavailable, apply fail-closed fallback and emit `UnavailableGuidancePayload`.
- No fallback when all required dependencies are available.

## Data Lifecycle Rules

- Submission attempts, conflict records, dependency records, and guidance payloads are session-domain runtime data.
- SQLite ownership for identity/profile remains unchanged.
- Neo4j ownership for NHL player-graph validation remains unchanged.
