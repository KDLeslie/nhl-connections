# Contract: Invalid Player Submission Feedback Interface (UC-44)

## Purpose

Define externally visible behavior for player submission validation rejections, including multi-message invalid feedback, timer-safe rejection handling, and validation-unavailable retry semantics.

## Roles

- `registered_user`: submit player moves and receive validation outcomes.
- `guest_user`: submit player moves and receive validation outcomes.
- `admin`: no new UC-44-specific interface; existing admin behavior unchanged.

## Interfaces

### 1) Submit Player Move

- **Method**: `POST`
- **Path**: `/api/matches/{matchId}/submissions`
- **Caller Role**: active participant (`registered_user` or `guest_user`) with valid session

#### Request Body
- `submissionId` (string)
- `submittedPlayer` (string)
- `turnId` (string)

#### Request Policy Rules
- Leading/trailing spaces are trimmed before validation.
- Case normalization is applied before validation lookup/rule checks.
- Rejection guidance selection must classify next step as either `correct_input` or `choose_different_player`.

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
    - `reasonCategory` (`player_not_found` | `invalid_connection` | `duplicate_submission` | `powerup_blocked`)
    - `message` (string)
    - `nextStep` (string)
    - `nextStepClass` (`correct_input` | `choose_different_player`)
  - `messageGroupId` (string)
  - `replacedPriorMessageGroup` (boolean)
  - `replacedPriorMessageGroupId` (string, nullable)
  - `dismissalTimerRestarted` (boolean)
  - `messageAutoDismissSeconds` = `3`

Notes:
- If multiple invalid reasons apply, all applicable reasons must be included as separate `errors[]` entries.
- For `powerup_blocked`, message must include blocked player and blocking opponent display name.
- If a new rejection occurs before prior group dismissal, the prior group must be replaced and `dismissalTimerRestarted=true`.

#### Validation Unavailable Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `submissionId` (string)
  - `validationStatus` = `validation_unavailable`
  - `stateChanged` = `false`
  - `turnAdvanced` = `false`
  - `timerBehavior` = `running_unchanged`
  - `autoRetryWindowSeconds` = `30`
  - `autoRetryBoundaryInclusiveMs` = `30000`
  - `manualRetryStartsWhenElapsedMsGt` = `30000`
  - `manualRetryRequired` (boolean)
  - `guidanceMessage` (string)

Retry boundary semantics:
- Auto-retry remains valid while elapsed retry time `<= 30000` ms.
- Manual retry becomes required when elapsed retry time `> 30000` ms.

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
- **Event**: `submission_rejected`
- **Payload**:
  - `submissionId` (string)
  - `playerId` (string)
  - `validationStatus` (`rejected` | `validation_unavailable`)
  - `errors` (array, optional for unavailable path)
  - `messageGroupId` (string, optional for rejected path)
  - `replacedPriorMessageGroup` (boolean, optional for rejected path)
  - `dismissalTimerRestarted` (boolean, optional for rejected path)
  - `timerBehavior` = `running_unchanged`
  - `messageAutoDismissSeconds` = `3` (for `rejected`)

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
- All applicable invalid reasons must be emitted separately in rejection payloads.
- Validation-unavailable handling must auto-retry up to 30 seconds, then require manual retry.
- If rejection groups overlap in time, new rejection replaces prior group and restarts dismissal timer.
- Normalization (spaces/case) must be applied before validation and reflected in guidance classification.
- Required operational signals must be queryable for review: rejection reason category, timer-integrity outcome, retry terminal outcome.

## Behavioral Guarantees

- Invalid submissions receive clear, actionable feedback without page refresh or extra navigation.
- Successful corrected submission after rejection remains possible in same turn context (subject to remaining timer).
- Unavailable validation path never accepts unvalidated move.
- Retry-boundary behavior is deterministic at the 30.000-second boundary (`<=30000` auto-retry, `>30000` manual retry required).

## Error Semantics

- Invalid session/authentication returns authorization/session errors.
- Malformed request body returns explicit validation errors.
- Unknown `submissionId` for retry/cancel endpoints returns not-found error scoped to caller's match/session context.
