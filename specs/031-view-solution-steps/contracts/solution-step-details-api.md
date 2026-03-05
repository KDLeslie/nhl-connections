# Contract: Solution Step Details Interface (UC-31)

## Purpose

Define interface behavior for viewing the number of steps in a solo player's submitted solution after challenge completion.

## Roles

- `guest_user`: may request solution details for owned solo attempts.
- `registered_user`: may request solution details for owned solo attempts.
- `admin`: no privileged override behavior introduced in this feature.

## Interfaces

### 1) View Solution Details

- **Method**: `GET`
- **Path**: `/api/practice/single-player/{attemptId}/solution-details`
- **Caller Role**: attempt owner (`guest_user` or `registered_user`)

#### Request Parameters
- `attemptId` (path, required)

#### Behavior Rules
- The read operation is side-effect free and does not modify completed-attempt data.
- For valid completed attempts, response should return labeled step count in normal conditions within 500 ms.
- If completion data is temporarily unreadable at the completion boundary, system performs automatic retry with max 1 second total window.
- If retry window expires without readable valid data, return unavailable response without numeric step count.
- For rapid repeated requests under identical unchanged conditions, response semantics must remain internally consistent: available responses return identical `stepCount`; unavailable responses return the same unavailable reason classification and non-degrading guidance semantics.

#### Available Response
- **Status**: `200 OK`
- **Body**:
  - `attemptId` (string)
  - `availability` = `available`
  - `stepCount` (integer, >=1)
  - `label` (string, e.g., `Your Steps`)
  - `message` (string, optional explanatory text)

#### Unavailable (Invalid/Incomplete/Missing) Response
- **Status**: `409 Conflict`
- **Body**:
  - `attemptId` (string)
  - `availability` (`unavailable_invalid` | `unavailable_incomplete` | `unavailable_missing`)
  - `stepCount` = `null`
  - `message` (string; clear explanation that step info is unavailable)

#### Unavailable (Read Timeout After Retry Window) Response
- **Status**: `503 Service Unavailable`
- **Body**:
  - `attemptId` (string)
  - `availability` = `unavailable_timeout`
  - `stepCount` = `null`
  - `retryWindowMs` = `1000`
  - `message` (string; clear unavailable guidance)

## Policy Guarantees

- Repeated reads for unchanged attempt data return identical step count.
- Invalid or incomplete attempts never return numeric step count.
- Displayed count equals authoritative completed solution path step count.
- Repeated unavailable responses under identical unchanged conditions preserve the same unavailable reason classification (`unavailable_invalid`, `unavailable_incomplete`, `unavailable_missing`, or `unavailable_timeout`) and do not degrade into conflicting unavailable semantics.

## FR Traceability Annotations

- **FR-001**: Player can request solution details.
- **FR-002/FR-003/FR-005**: Read from stored completed solution and return authoritative count.
- **FR-004**: Labeled step count display contract field (`label`).
- **FR-006/FR-010**: Immediate availability and latency target semantics for valid completed attempts.
- **FR-007**: Unavailable behavior for invalid/incomplete/missing completion states.
- **FR-008/FR-009**: Read-only and repeated-read consistency guarantees.
- **FR-011/FR-012/FR-013**: Bounded automatic retry and timeout-unavailable outcome.
- **FR-014**: Available response step-count contract enforces positive integer semantics (`stepCount >= 1`).
- **FR-015**: Behavior rules and policy guarantees enforce repeated-request internal consistency for both available and unavailable outcomes under identical unchanged conditions.

## Error Semantics

- Unauthorized or cross-session attempt access returns authorization/session errors.
- Unknown `attemptId` returns scoped not-found or `unavailable_missing` per endpoint policy.
- Malformed request parameters return validation error.
