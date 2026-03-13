# Contract: Invalid Player Submission Feedback Interface (UC-44)

## Purpose

Define the invalid-feedback branches of the shared match submission contract so players receive clear, immediate, authoritative error messages without altering turn progression.

## Roles

- `registered_user`: submit player moves and receive validation outcomes.
- `guest_user`: submit player moves and receive validation outcomes.
- `admin`: no new UC-44-specific public submission path; existing review behavior is unchanged.

## Interfaces

### 1) Submit Player Move

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/submissions`
- **Caller Role**: active participant (`registered_user` or `guest_user`) with valid session

#### Request Body
- `submissionId` (string)
- `turnId` (string)
- `submittedPlayerText` (string)

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `accepted`
  - `stateChanged` = `true`
  - `turnAdvanced` = `true`

#### Rejected Invalid Response
- **Status**: `409 Conflict` or `422 Unprocessable Entity`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `rejected`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `timerBehavior` = `running_unchanged`
  - `errors` (array, one or more)
    - `reasonCategory` (`player_not_found` | `invalid_connection` | `duplicate_submission` | `powerup_blocked` | `unsupported_league` | `rule_violation`)
    - `reasonCode` (string)
    - `message` (string)
    - `nextStep` (string)
    - `nextStepClass` (`correct_input` | `choose_different_player` | `wait_for_recovery` | `retry_now`)
    - `blockedPlayerName` (string, optional)
    - `blockingOpponentDisplayName` (string, optional)
    - `canonicalPlayerId` (string, optional)
    - `priorChainEntryId` (string, optional)
    - `priorOrderIndex` (integer, optional)
  - `messageGroupId` (string)
  - `replacedPriorMessageGroup` (boolean)
  - `replacedPriorMessageGroupId` (string, nullable)
  - `dismissalTimerRestarted` (boolean)
  - `messageAutoDismissSeconds` = `3`

#### Ambiguous Identity Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `ambiguous`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `disambiguation`
    - `candidates` (array)
    - `expiresAt` (timestamp)

#### Validation Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `validation_unavailable`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `timerBehavior` = `running_unchanged`
  - `retryContext`
    - `reasonCode` = `validation_unavailable`
    - `retryMode` = `auto_retry_then_manual`
    - `autoRetryWindowSeconds` = `30`
    - `stateExpectation` = `match_progress_unchanged`
    - `guidanceMessage` (string)

### 2) Validation Retry Status

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/retry-status`
- **Caller Role**: submitting participant with valid session

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` (`validation_unavailable` | `retrying` | `ready_for_manual_retry` | `recovered`)
  - `retryWindowRemainingSeconds` (integer, nullable)
  - `retryWindowRemainingMs` (integer, nullable)
  - `boundaryInclusiveMs` = `30000`
  - `manualRetryStartsWhenElapsedMsGt` = `30000`
  - `manualRetryRequired` (boolean)

### 3) Submission Canceled

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/cancel`
- **Caller Role**: active participant (`registered_user` or `guest_user`) with valid session

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `canceled`
  - `validationPerformed` = `false`
  - `stateChanged` = `false`

## Real-Time Feedback Event Contract

- **Channel**: `match/{matchId}/submission-feedback`
- **Event**: `submission_validation_result`
- **Payload**:
  - `submissionId` (string)
  - `participantId` (string)
  - `validationStatus` (`accepted` | `ambiguous` | `rejected` | `validation_unavailable` | `canceled`)
  - `errors` (array, optional)
  - `messageGroupId` (string, optional)
  - `replacedPriorMessageGroup` (boolean, optional)
  - `dismissalTimerRestarted` (boolean, optional)
  - `timerBehavior` (`running_unchanged`, optional)
  - `retryContext` (object, optional)
  - `disambiguation` (object, optional)

### 4) Operational Signal Query

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/submissions/{submissionId}/operational-signals`
- **Caller Role**: active participant for own submission; `admin` may access any submission within the match scope

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `submissionId` (string)
  - `signals` (array)
    - `signalType` (`rejected_reason_category` | `timer_integrity_outcome` | `retry_terminal_outcome`)
    - `signalValue` (string)
    - `recordedAt` (timestamp)

## Policy Rules

- Rejected and canceled submissions must not mutate authoritative turn progression.
- Turn timer must continue running during rejection display and retry handling.
- All applicable invalid reasons must be emitted separately in `errors[]`.
- Validation-unavailable handling may auto-retry for up to 30 seconds, then require manual retry.
- If rejection groups overlap in time, a new rejection replaces the prior visible message group and restarts dismissal timing.
- Normalization (spaces/case) must be applied before validation and reflected in guidance classification.

## Error Semantics

- Invalid session or authentication returns authorization/session errors.
- Malformed request body returns explicit validation errors.
- Unknown `submissionId` for retry or cancel endpoints returns match-scoped not-found behavior.
