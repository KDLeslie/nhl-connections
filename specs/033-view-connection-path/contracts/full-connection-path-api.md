# Contract: Full Connection Path Interface (UC-33)

## Purpose

Define externally visible behavior for viewing the full ordered path of a completed solo attempt, including explicit readability semantics, unavailable semantics, and close/cancel behavior.

## Roles

- `guest_user`: primary solo player role for path review.
- `registered_user`: authenticated player role with equivalent path-view behavior.
- `admin`: no privileged bypass for another player's path-view access in this feature.

## Interfaces

### 1) Get Full Connection Path for Completed Attempt

- **Method**: `GET`
- **Path**: `/api/practice/single-player/attempts/{attemptId}/full-path`
- **Caller Role**: owning player session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `attemptId` (string)
  - `pathStatus` = `available`
  - `startPlayer` (object: `playerId`, `displayName`)
  - `endPlayer` (object: `playerId`, `displayName`)
  - `fullPath` (ordered array)
    - step item: `sequenceIndex`, `playerId`, `displayName`, `teamContext`, `overlapSeasonContext`
  - `fullSequenceVisible` = `true`
  - `orderIndicatorMode` = `explicit_sequence_index`
  - `displayLatencyMs` (integer)

#### Behavioral Guarantees
- Path order matches authoritative stored sequence exactly.
- `fullPath` includes both start and end players.
- Each step includes player name plus teammate context (`teamContext`, `overlapSeasonContext`).
- Explicit step-order indicators are provided and full-sequence visibility is preserved in the baseline full-path view (FR-005b).
- In normal operation, at least 95% of valid requests return with `displayLatencyMs <= 1000`.
- Repeated requests for unchanged attempts return identical path content.

### 2) Invalid/Incomplete or Missing Valid Path Response

- **Status**: `409 Conflict`
- **Body**:
  - `attemptId` (string)
  - `pathStatus` = `unavailable_invalid_or_incomplete`
  - `message` (string)
  - `showPath` = `false`

#### Behavioral Guarantees
- No partial or misleading "full path" payload is returned.
- Response clearly indicates full-path view is unavailable due to attempt validity/completeness state.

### 3) Temporary Retrieval Failure Response

- **Status**: `503 Service Unavailable`
- **Body**:
  - `attemptId` (string)
  - `pathStatus` = `temporary_unavailable`
  - `message` (string)
  - `nextStep` = `retry_manually`
  - `attemptEligibilityUnchanged` = `true`
  - `retryEligible` = `true`
  - `interruptionRecoverable` = `true`
  - `showPath` = `false`

#### Behavioral Guarantees
- Temporary retrieval failures are distinct from invalid/incomplete attempt outcomes.
- `temporary_unavailable` is emitted only when interruption is recoverable and attempt eligibility remains unchanged for the same attempt (FR-014a).
- Player is instructed to retry manually and retry can succeed after interruption recovery.

### 4) Cancel/Close Path View

- **Method**: `POST`
- **Path**: `/api/practice/single-player/attempts/{attemptId}/full-path/close`
- **Caller Role**: owning player session (`guest_user` or `registered_user`)

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `attemptId` (string)
  - `pathStatus` = `closed`
  - `stateChanged` = `false`
  - `message` (string)

#### Behavioral Guarantees
- Closing/canceling path view does not mutate stored full-path data.
- If close occurs before display completion, no full path payload is shown.

## Access and Security Semantics

- Session ownership check is mandatory for all endpoints.
- Requests for non-owned attempts return authorization/access-denied errors.
- No additional secret material is introduced by this feature.

## FR Traceability Annotations

- **FR-001 / FR-001a**: Owned-attempt path-view request support.
- **FR-002 / FR-003 / FR-004**: Retrieve and present full authoritative ordered path with endpoints.
- **FR-005 / FR-005a / FR-005b**: Readable per-step output with player + context fields, explicit step-order indicators, and preserved full-sequence visibility.
- **FR-006 / FR-007**: Repeated-view consistency and read-only guarantees.
- **FR-008 / FR-009**: Invalid/incomplete unavailable behavior with no misleading partial path.
- **FR-010 / FR-011 / FR-012**: Close/cancel semantics before or during display with non-mutating behavior.
- **FR-013**: Display latency target expressed through `displayLatencyMs` and response guarantee.
- **FR-014 / FR-014a**: Distinct temporary-unavailable response with manual retry guidance, recoverable interruption semantics, and unchanged eligibility guarantees.

## Error Semantics

- Unauthorized/expired session: authentication error response.
- Attempt not found or not owned by caller: scoped not-found/access-denied response.
- Attempt state incompatible with full-path display: invalid/incomplete unavailable response semantics.
