# Data Model: Clear Invalid Submission Errors (UC-44)

## Entity: PlayerSubmissionAttempt

- **Description**: A player-provided move candidate submitted during an active turn.
- **Fields**:
  - `submissionId` (string, unique)
  - `matchId` (string)
  - `turnId` (string)
  - `playerId` (string)
  - `submittedPlayerValue` (string)
  - `submittedAt` (timestamp)
  - `submissionStatus` (enum: `received`, `validated`, `accepted`, `rejected`, `canceled`)
- **Validation Rules**:
  - Submission must belong to an active authenticated participant in the match.
  - Only one terminal status is allowed per submission (`accepted`, `rejected`, or `canceled`).

## Entity: ValidationFailureMessage

- **Description**: A single user-facing failure reason for a rejected submission.
- **Fields**:
  - `messageId` (string, unique)
  - `submissionId` (string)
  - `reasonCategory` (enum: `player_not_found`, `invalid_connection`, `duplicate_submission`, `powerup_blocked`, `validation_unavailable`)
  - `messageText` (string)
  - `nextStepGuidance` (string)
  - `createdAt` (timestamp)
- **Validation Rules**:
  - At least one `ValidationFailureMessage` is required for each rejected submission.
  - Multiple messages are permitted and must be emitted as separate entries when multiple failures apply.
  - Each message must carry normalized guidance class in `nextStepGuidance` (`correct_input` or `choose_different_player`).

## Entity: SubmissionValidationOutcome

- **Description**: Canonical server decision for one submission attempt.
- **Fields**:
  - `outcomeId` (string, unique)
  - `submissionId` (string, unique)
  - `outcomeStatus` (enum: `accepted`, `rejected`, `validation_unavailable`, `canceled`)
  - `failureMessages` (array of `ValidationFailureMessage`)
  - `stateChanged` (boolean)
  - `evaluatedAt` (timestamp)
- **Validation Rules**:
  - `stateChanged=true` only for `accepted` outcomes.
  - `rejected`, `validation_unavailable`, and `canceled` outcomes must have `stateChanged=false`.
  - `rejected` and `validation_unavailable` outcomes must include failure or guidance messaging.

## Entity: TurnTimerState

- **Description**: Authoritative timer state for active turn processing.
- **Fields**:
  - `matchId` (string)
  - `turnId` (string)
  - `remainingMs` (integer)
  - `lastTickAt` (timestamp)
  - `timerStatus` (enum: `running`, `expired`)
- **Validation Rules**:
  - Invalid submission handling must not pause or reset timer when `timerStatus=running`.
  - Timer progression is independent of rejection message display lifecycle.

## Entity: ValidationRetryWindow

- **Description**: Policy state for temporary validation-unavailable handling.
- **Fields**:
  - `submissionId` (string, unique)
  - `autoRetryStartedAt` (timestamp)
  - `autoRetryDeadlineAt` (timestamp)
  - `boundaryInclusiveMs` (integer, fixed: 30000)
  - `manualRetryStartsWhenElapsedMsGt` (integer, fixed: 30000)
  - `manualRetryRequired` (boolean)
- **Validation Rules**:
  - Auto-retry window length is fixed at 30.000 seconds from `autoRetryStartedAt`.
  - Auto-retry is valid while `elapsedMs <= boundaryInclusiveMs`.
  - `manualRetryRequired=true` once deadline passes without recovery.
  - Manual retry is required when `elapsedMs > manualRetryStartsWhenElapsedMsGt`.

## Entity: ErrorDisplayLifecycle

- **Description**: UI lifecycle policy for invalid submission message visibility.
- **Fields**:
  - `submissionId` (string)
  - `messageGroupId` (string)
  - `messageId` (string)
  - `displayedAt` (timestamp)
  - `dismissAt` (timestamp)
  - `dismissReason` (enum: `auto_timeout`, `user_action`, `manual_close`)
  - `replacedPriorGroup` (boolean)
  - `replacementFromGroupId` (string, nullable)
  - `dismissalTimerRestarted` (boolean)
- **Validation Rules**:
  - Auto-dismiss timeout is fixed at 3 seconds when no player action occurs.
  - Dismissal must not alter authoritative match progression state.
  - If a new rejected submission arrives before prior group dismissal, prior `messageGroupId` is replaced and `dismissalTimerRestarted=true` for the new group.

## Entity: InputNormalizationPolicy

- **Description**: Canonical normalization policy applied before validation.
- **Fields**:
  - `policyId` (string, unique)
  - `trimLeadingTrailingWhitespace` (boolean, fixed: true)
  - `caseNormalizationMode` (enum: `case_insensitive_match`)
  - `normalizationAppliedBeforeValidation` (boolean, fixed: true)
- **Validation Rules**:
  - Normalization must execute before all validation reason checks.
  - Normalized submission text is the authoritative value for lookup and rule evaluation.

## Entity: GuidanceSelectionPolicy

- **Description**: Policy that maps validation outcomes to correction guidance classes.
- **Fields**:
  - `policyId` (string, unique)
  - `guidanceClasses` (enum set: `correct_input`, `choose_different_player`)
  - `selectionRule` (enum: `reason_category_mapped`)
- **Validation Rules**:
  - Every rejected validation message must include exactly one guidance class.
  - Guidance class must align with rejection reason category mapping.

## Entity: ObservabilitySignalRecord

- **Description**: Required operational signal emitted for validation lifecycle conformance.
- **Fields**:
  - `signalId` (string, unique)
  - `submissionId` (string)
  - `matchId` (string)
  - `signalType` (enum: `rejected_reason_category`, `timer_integrity_outcome`, `retry_terminal_outcome`)
  - `signalValue` (string)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - Rejected submissions must emit `rejected_reason_category` signal(s).
  - Rejected and unavailable flows must emit `timer_integrity_outcome=unchanged`.
  - Retry flows must emit terminal signal value `recovered` or `manual_retry_required`.

## Relationships

- `PlayerSubmissionAttempt` 1:1 `SubmissionValidationOutcome`.
- `SubmissionValidationOutcome` 1:N `ValidationFailureMessage`.
- `PlayerSubmissionAttempt` 1:0..1 `ValidationRetryWindow`.
- `PlayerSubmissionAttempt` 1:N `ErrorDisplayLifecycle`.
- `TurnTimerState` 1:N `PlayerSubmissionAttempt` for submissions processed during that turn.
- `InputNormalizationPolicy` governs `PlayerSubmissionAttempt` preprocessing.
- `GuidanceSelectionPolicy` governs `ValidationFailureMessage.nextStepGuidance`.
- `PlayerSubmissionAttempt` 1:N `ObservabilitySignalRecord`.

## State Transitions

### Submission Lifecycle
- `received -> validated -> accepted`.
- `received -> validated -> rejected`.
- `received -> validation_unavailable -> retried -> validated`.
- `received -> canceled`.

### Retry Handling
- `validation_unavailable -> auto_retry_active (<=30s) -> recovered_validation` or `manual_retry_required`.
- Boundary semantics: `auto_retry_active` includes exact `elapsedMs = 30000`; `manual_retry_required` starts at first evaluation where `elapsedMs > 30000`.

### Timer Integrity
- `running` remains `running` across invalid rejection display and auto-dismiss.
- `running -> expired` only by timer countdown, not by message handling.

### Message Group Lifecycle
- `group_displayed -> auto_timeout_dismissed`.
- `group_displayed -> replaced_by_new_group` (prior group closed; new group timer starts at replacement time).

## Data Lifecycle Rules

- Submission outcomes and error messages are session-domain runtime data for active and recently completed matches.
- Identity/profile ownership remains in SQLite and is not modified by this feature.
- NHL relationship graph ownership remains in Neo4j and continues to drive validation logic.
