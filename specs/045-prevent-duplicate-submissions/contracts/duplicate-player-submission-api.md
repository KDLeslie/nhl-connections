# Contract: Duplicate Player Submission Interface (UC-45)

## Purpose

Define the duplicate-prevention branches of the shared match submission contract, including deterministic conflict precedence and fail-closed dependency-unavailable behavior.

## Roles

- `registered_user`: submit player moves in active matches.
- `guest_user`: submit player moves in active matches.
- `admin`: view dependency/fallback and conflict-resolution policy records via operational review endpoints.

## Interfaces

### 1) Submit Player Move

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/submissions`
- **Caller Role**: active participant (`registered_user` or `guest_user`) with valid session

#### Request Body
- `submissionId` (string)
- `turnId` (string)
- `submittedPlayerText` (string)

#### Request Policy Rules
- Duplicate checks use canonical player identity from validation output.
- Duplicate scope is match-wide in multiplayer.
- FR-015 precedence policy is normative and deterministic:
  - Primary precedence: earliest `serverAcceptedAt` timestamp wins.
  - Secondary tie-break: if timestamp granularity ties, lexicographically smaller `submissionId` wins.

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `accepted`
  - `canonicalPlayerId` (string)
  - `serverAcceptedAt` (timestamp)
  - `turnAdvanced` = `true`
  - `stateChanged` = `true`

#### Duplicate Rejection Response
- **Status**: `409 Conflict`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `rejected`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `timerBehavior` = `running_unchanged`
  - `errors` (array with one required duplicate entry)
    - `reasonCategory` = `duplicate_submission`
    - `reasonCode` = `duplicate_player`
    - `message` (string; duplicates not allowed + submit different player)
    - `nextStep` (string)
    - `nextStepClass` = `choose_different_player`
    - `canonicalPlayerId` (string)
    - `priorChainEntryId` (string, optional)
    - `priorOrderIndex` (integer, optional)
    - `conflictResolutionPolicy` = `serverAcceptedAt_then_submissionId_lexicographic`
    - `wonBySubmissionId` (string, optional)
    - `tieBreakApplied` (boolean)

#### Duplicate Check Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `validation_unavailable`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `timerBehavior` = `running_unchanged`
  - `retryContext`
    - `reasonCode` = `duplicate_check_temporarily_unavailable`
    - `retryMode` = `manual_retry_allowed`
    - `stateExpectation` = `match_progress_unchanged`
    - `guidanceMessage` (string, includes reason + retry + unchanged-state guidance)

### 2) Cancel Pending Submission

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/cancel`
- **Caller Role**: submitting active participant

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `canceled`
  - `validationPerformed` = `false`
  - `stateChanged` = `false`

### 3) Real-Time Submission Feedback Event

- **Channel**: `match/{matchId}/submission-feedback`
- **Event**: `submission_validation_result`
- **Payload**:
  - `submissionId` (string)
  - `participantId` (string)
  - `validationStatus` (`accepted` | `rejected` | `validation_unavailable` | `canceled`)
  - `canonicalPlayerId` (string, optional)
  - `serverAcceptedAt` (timestamp, optional)
  - `stateChanged` (boolean)
  - `turnAdvanced` (boolean)
  - `errors` (array, optional for duplicate rejection)
  - `retryContext` (object, optional for unavailable)

### 4) Dependency/Fallback Evaluation Query

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/dependency-evaluation`
- **Caller Role**: submitting participant; `admin` for operational review

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `canonicalIdentityDependencyStatus` (`available` | `unavailable`)
  - `usedPlayerRecordDependencyStatus` (`available` | `unavailable`)
  - `fallbackPolicy` = `fail_closed_reject_submission`
  - `fallbackApplied` (boolean)
  - `fallbackTriggerCondition` = `any_required_dependency_unavailable`

## Dependency Policy Guarantees (D-001..D-003)

- **D-001**: Canonical identity resolution availability is required for FR-011 through FR-015 decisions.
- **D-002**: Session used-player record availability is required for FR-001, FR-006, FR-007, and FR-014 outcomes.
- **D-003**: If either D-001 or D-002 is unavailable, submission MUST fail closed as `validation_unavailable` and include full structured retry guidance.

## Error Semantics

- Invalid session or unauthorized participant returns authorization/session error.
- Malformed request returns request-validation error.
- Unknown submission identifier on cancel or dependency-evaluation query returns scoped not-found error.
