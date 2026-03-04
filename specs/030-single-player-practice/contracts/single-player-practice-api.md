# Contract: Single-Player Practice Interface (UC-30)

## Purpose

Define interface behavior for starting a random practice challenge, submitting teammate connections, handling invalid inputs/failures, and returning completion metrics.

## Roles

- `guest_user`: primary actor for solo practice flow.
- `registered_user`: may also run solo practice with identical gameplay behavior.
- `admin`: no privileged gameplay path in this feature.

## Interfaces

### 1) Start Single-Player Practice

- **Method**: `POST`
- **Path**: `/api/practice/single-player/start`
- **Caller Role**: `guest_user` or `registered_user`

#### Request Body
- empty (or optional session context only)

#### Behavior Rules
- System attempts challenge generation up to 3 automatic tries.
- Each startup generation/validation run must complete within 15 seconds.
- If all automatic attempts fail, return stable failure response with manual retry guidance.

#### Success Response
- **Status**: `201 Created`
- **Body**:
  - `practiceAttemptId` (string)
  - `startPlayer` (object: `playerId`, `displayName`)
  - `endPlayer` (object: `playerId`, `displayName`)
  - `currentPlayer` (object: `playerId`, `displayName`; initialized to `startPlayer`)
  - `status` = `active`
  - `stepCount` = `0`
  - `chain` (array; initial start player only)
  - `shortestPathLengthRevealed` = `false`

#### Startup Failure Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `status` = `challenge_generation_failed`
  - `automaticAttempts` = `3`
  - `message` (string; challenge unavailable)
  - `retryAction` = `manual_try_again`

#### Startup Timeout Response
- **Status**: `504 Gateway Timeout`
- **Body**:
  - `status` = `challenge_generation_timeout`
  - `timeoutMs` = `15000`
  - `message` (string; startup timed out)
  - `retryAction` = `manual_try_again`

### 2) Submit Connection Guess

- **Method**: `POST`
- **Path**: `/api/practice/single-player/{practiceAttemptId}/submissions`
- **Caller Role**: attempt owner (`guest_user` or `registered_user`)

#### Request Body
- `submittedPlayerText` (string)

#### Accepted Response
- **Status**: `200 OK`
- **Body**:
  - `submissionOutcome` = `accepted`
  - `currentPlayer` (object)
  - `chain` (array)
  - `stepCount` (integer)
  - `attemptStatus` (`active` or `completed`)
  - `completionResult` (object, optional)
    - `stepCount` (integer)
    - `shortestPathLength` (integer)

#### Invalid/Rejected Responses

- **Status**: `400 Bad Request`
  - `submissionOutcome` = `rejected_invalid_player`
  - `message` (string)
  - `reasonCategory` = `invalid_player`
  - `nextStep` = `submit_recognized_player`
  - `progressUnchanged` = `true`
  - `stateChanged` = `false`

- **Status**: `422 Unprocessable Entity`
  - `submissionOutcome` = `rejected_not_teammate`
  - `message` (string)
  - `reasonCategory` = `not_teammate`
  - `nextStep` = `submit_valid_teammate`
  - `progressUnchanged` = `true`
  - `stateChanged` = `false`

- **Status**: `409 Conflict`
  - `submissionOutcome` = `rejected_repeated_player`
  - `message` (string)
  - `reasonCategory` = `repeated_player`
  - `nextStep` = `submit_new_player`
  - `progressUnchanged` = `true`
  - `stateChanged` = `false`

- **Status**: `503 Service Unavailable`
  - `submissionOutcome` = `rejected_dependency_unavailable`
  - `message` (string)
  - `reasonCategory` = `dependency_unavailable`
  - `nextStep` = `retry_submission`
  - `progressUnchanged` = `true`
  - `stateChanged` = `false`

#### Policy Guarantees
- Rejected submissions do not change current player, chain, or step count.
- Repeated players in the chain are always rejected.
- Shortest-path length is returned only in completion result.
- Submission requests for completed attempts are rejected and leave completion state unchanged.

### 3) Exit Active Practice Attempt

- **Method**: `POST`
- **Path**: `/api/practice/single-player/{practiceAttemptId}/exit`
- **Caller Role**: attempt owner

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `practiceAttemptId` (string)
  - `status` = `abandoned` (for active attempts) or `completed` (for already completed attempts)
  - `completionShown` = `false` (active attempt exit) or `true` (already completed attempt)

### 4) Get Current Practice State

- **Method**: `GET`
- **Path**: `/api/practice/single-player/{practiceAttemptId}`
- **Caller Role**: attempt owner

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `practiceAttemptId` (string)
  - `status` (`active` | `completed` | `abandoned`)
  - `startPlayer` (object)
  - `endPlayer` (object)
  - `currentPlayer` (object)
  - `chain` (array)
  - `stepCount` (integer)
  - `completionResult` (object, nullable)

## FR Traceability Annotations

- **FR-001..FR-003**: Start endpoint startability + valid pair constraints + startup failure semantics.
- **FR-004..FR-009**: Submission endpoint acceptance/rejection/completion behavior.
- **FR-008a**: Rejection responses include required structured fields (`reasonCategory`, `nextStep`, `progressUnchanged`).
- **FR-010/FR-015**: Completion result includes shortest-path length only after completion.
- **FR-011/FR-012**: Completed-attempt lock and explicit exit endpoint.
- **FR-013/FR-017**: Retry limit and startup timeout fallback semantics.
- **FR-014/FR-016**: Session-scoped attempt lifecycle and repeated-player rejection behavior.
- **FR-018**: Startup success + current-state responses expose complete in-progress field set (Start Player, End Player, current player, chain, step count).
- **FR-019**: Exit endpoint preserves completed state and completion visibility when exiting after completion.
- **FR-020**: Submission rejection path explicitly includes dependency-unavailable outcome with retry guidance and unchanged-progress confirmation.

## Error Semantics

- Unauthorized or cross-session attempt access returns authorization/session errors.
- Submission against non-active attempt returns scoped invalid-state error.
- Unknown `practiceAttemptId` returns scoped not-found error.
