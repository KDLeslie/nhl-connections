# Data Model: Validate Each Step of Connection (UC-32)

## Entity: SoloChallengeSession

- **Description**: Active solo challenge context for connection-building progress.
- **Fields**:
  - `challengeId` (string, unique)
  - `sessionId` (string)
  - `status` (enum: `active`, `completed`, `abandoned`)
  - `startPlayerId` (string)
  - `endPlayerId` (string)
  - `currentPlayerId` (string)
  - `acceptedChain` (ordered array of player IDs)
  - `ruleProfileId` (string)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - `acceptedChain[0]` must equal `startPlayerId`.
  - `currentPlayerId` must equal last element in `acceptedChain` while status is `active`.
  - Only `active` sessions accept new submissions.

## Entity: ValidationRuleProfile

- **Description**: Challenge-bound teammate eligibility rule configuration applied during validation.
- **Fields**:
  - `ruleProfileId` (string, unique)
  - `profileName` (string)
  - `profileDescription` (string)
  - `teamOverlapPolicy` (enum, profile-defined)
  - `applicabilityScope` (enum: `challenge`)
  - `isVisibleToPlayer` (boolean)
- **Validation Rules**:
  - Exactly one `ValidationRuleProfile` is bound to each active `SoloChallengeSession`.
  - Bound profile must remain stable for the lifetime of the active challenge.
  - Canonical policy term is **active challenge rule profile**; references to "active match rule profile" are treated as legacy wording for the same bound challenge-level policy.
  - If baseline UC/AT wording implies a uniform teammate rule, the bound active challenge rule profile takes precedence; if no alternate profile is assigned, the default baseline profile applies.

## Entity: StepDraftSubmission

- **Description**: In-progress player input before final submission.
- **Fields**:
  - `draftId` (string, unique)
  - `challengeId` (string)
  - `enteredText` (string)
  - `recognizedPlayerId` (string, nullable)
  - `submitEnabled` (boolean)
  - `draftState` (enum: `editing`, `ready_to_submit`, `canceled`, `submitted`)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - `submitEnabled` is `true` only when `recognizedPlayerId` is not null.
  - `canceled` drafts must not produce validation outcomes.

## Entity: StepSubmissionAttempt

- **Description**: Finalized submission attempt evaluated against current challenge state.
- **Fields**:
  - `submissionId` (string, unique)
  - `challengeId` (string)
  - `fromPlayerId` (string)
  - `toPlayerId` (string)
  - `submittedAt` (timestamp)
  - `attemptState` (enum: `processing`, `resolved`)
  - `outcomeType` (enum: `accepted`, `rejected_invalid_connection`, `rejected_unrecognized_player`, `temporary_unavailable`, `canceled`)
  - `feedbackShownAt` (timestamp, nullable)
  - `feedbackLatencyMs` (integer, nullable)
- **Validation Rules**:
  - Exactly one resolved outcome per `submissionId`.
  - `feedbackLatencyMs` equals elapsed milliseconds between `submittedAt` and `feedbackShownAt` for finalized outcomes.
  - `canceled` and `rejected_unrecognized_player` outcomes cannot coexist with teammate-validation lookup records.

## Entity: TeammateValidationRecord

- **Description**: Authoritative teammate-check execution record for a submission.
- **Fields**:
  - `validationRecordId` (string, unique)
  - `submissionId` (string)
  - `ruleProfileId` (string)
  - `lookupStartedAt` (timestamp)
  - `retryWindowMs` (integer; fixed `2000`)
  - `retryWindowClosedAt` (timestamp, computed as `lookupStartedAt + retryWindowMs`)
  - `lookupFinishedAt` (timestamp, nullable)
  - `dependencyStatus` (enum: `available`, `transient_unavailable`)
  - `retryDurationMs` (integer)
  - `isTeammate` (boolean, nullable)
- **Validation Rules**:
  - `retryWindowMs` must equal `2000` for transient dependency handling.
  - `retryDurationMs` must be `<= retryWindowMs`.
  - `isTeammate` is null only when dependency remains unavailable after retry window.
  - Authoritative validation results arriving at or before `retryWindowClosedAt` determine final submission outcome.
  - Authoritative validation results arriving after `retryWindowClosedAt` MUST NOT override a submission already finalized as `temporary_unavailable`.

## Entity: ChallengeFeedbackEvent

- **Description**: User-visible validation feedback rendered after submission resolution.
- **Fields**:
  - `feedbackEventId` (string, unique)
  - `challengeId` (string)
  - `submissionId` (string)
  - `feedbackType` (enum: `valid_step`, `invalid_step`, `temporary_unavailable`)
  - `messageText` (string)
  - `shownAt` (timestamp)
- **Validation Rules**:
  - `feedbackType` must correspond to resolved submission outcome.
  - Feedback for accepted submissions and invalid submissions must be clear and actionable.

## Relationships

- `SoloChallengeSession` 1:1 `ValidationRuleProfile` (active binding by `ruleProfileId`).
- `SoloChallengeSession` 1:N `StepDraftSubmission`.
- `SoloChallengeSession` 1:N `StepSubmissionAttempt`.
- `StepSubmissionAttempt` 1:0..1 `TeammateValidationRecord` (absent only for canceled submissions).
- `StepSubmissionAttempt` 1:1 `ChallengeFeedbackEvent` for finalized non-canceled outcomes.

## State Transitions

### Draft submission lifecycle
- `editing -> ready_to_submit` when selected player is recognized.
- `editing|ready_to_submit -> canceled` when player cancels before final submit.
- `ready_to_submit -> submitted` when final submit is triggered.

### Submission lifecycle
- `processing -> resolved(accepted)` when teammate validation succeeds positively.
- `processing -> resolved(rejected_invalid_connection)` when teammate validation succeeds negatively.
- `processing -> resolved(temporary_unavailable)` when dependency unavailable beyond 2-second retry window.
- `submitted -> resolved(canceled)` only when cancel occurs before validation begins.
- `resolved(temporary_unavailable) -> resolved(temporary_unavailable)` on late-arriving validation results after `retryWindowClosedAt` (no outcome mutation allowed).

### Challenge lifecycle
- `active` remains unchanged for invalid, temporary-unavailable, or canceled submission outcomes.
- `active` advances `currentPlayerId` and `acceptedChain` only on accepted outcomes.

## Data Lifecycle Rules

- Challenge/session, submission, validation, and feedback records are session-domain runtime data.
- SQLite ownership for identity/profile data remains unchanged.
- Neo4j ownership for NHL graph teammate validation remains unchanged.
