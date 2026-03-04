# Contract: Duplicate Player Submission Interface (UC-45)

## Purpose

Define external behavior for duplicate-player prevention with explicit FR-015 deterministic conflict precedence, FR-016 structured temporary-unavailable guidance semantics, and D-001..D-003 dependency/fallback policy guarantees.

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
  - `validationStatus` = `rejected_duplicate`
  - `canonicalPlayerId` (string)
  - `duplicateScope` = `match_wide`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `message` (string; duplicates not allowed + submit different player)
  - `conflictResolutionPolicy` = `serverAcceptedAt_then_submissionId_lexicographic`
  - `wonBySubmissionId` (string, optional)
  - `tieBreakApplied` (boolean)
  - `feedbackLatencyTargetMs` = `100`

#### Duplicate Check Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `rejected_unavailable`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `retryMode` = `manual_retry_allowed`
  - `guidance` (object, required)
    - `reasonCode` = `duplicate_check_temporarily_unavailable`
    - `reasonText` (string, required)
    - `nextStepCode` = `retry_now`
    - `nextStepText` (string, required)
    - `stateExpectationCode` = `match_progress_unchanged`
    - `stateExpectationText` (string, required)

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
  - `validationStatus` (`accepted` | `rejected_duplicate` | `rejected_unavailable` | `canceled`)
  - `canonicalPlayerId` (string, optional)
  - `serverAcceptedAt` (timestamp, optional)
  - `stateChanged` (boolean)
  - `turnAdvanced` (boolean)
  - `conflictResolutionPolicy` (string, optional)
  - `tieBreakApplied` (boolean, optional)
  - `guidance` (object, optional for unavailable)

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
- **D-003**: If either D-001 or D-002 is unavailable, submission MUST fail closed as `rejected_unavailable` and include full FR-016 structured guidance payload.

## FR Traceability Annotations

- **FR-011/FR-012**: Request policy rules + duplicate scope guarantees.
- **FR-013/FR-015**: Conflict resolution policy fields and duplicate rejection conflict metadata.
- **FR-014/FR-016**: `503` unavailable response with required structured guidance object.
- **D-001/D-002/D-003**: Dependency/fallback query and policy guarantees section.

## Error Semantics

- Invalid session or unauthorized participant returns authorization/session error.
- Malformed request returns request-validation error.
- Unknown submission identifier on cancel or dependency-evaluation query returns scoped not-found error.
