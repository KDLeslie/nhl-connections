# Contract: Solution Step Details Interface (UC-31)

## Purpose

Define interface behavior for viewing the number of steps in a solo player's submitted solution after challenge completion.

## Implemented Surface Note

The planning draft modeled a dedicated `/solution-details` endpoint. The repository currently satisfies UC-31 through the existing single-player practice results surfaces:

- `GET /api/practice/single-player/{practiceAttemptId}` returns `completionResult.stepCount` once the owned attempt is complete.
- `POST /api/practice/single-player/{practiceAttemptId}/submissions` returns `completionResult.stepCount` on the completing submission.
- The frontend renders the labeled value through the existing completion results panel (`Your Steps`).

## Roles

- `guest_user`: may request solution details for owned solo attempts.
- `registered_user`: may request solution details for owned solo attempts.
- `admin`: no privileged override behavior introduced in this feature.

## Interfaces

### 1) View Solution Details

- **Method**: `GET`
- **Path**: `/api/practice/single-player/{practiceAttemptId}`
- **Caller Role**: attempt owner (`guest_user` or `registered_user`)

#### Request Parameters
- `practiceAttemptId` (path, required)

#### Behavior Rules
- The read operation is side-effect free and does not modify completed-attempt data.
- For valid completed attempts, response returns `completionResult.stepCount` and the frontend labels it as `Your Steps`.
- The implementation materializes completion data during the completing submission, so immediate follow-up reads in the same session expose the same completed data without a reload.
- Active, invalid, incomplete, or otherwise not-yet-completed attempts keep `completionResult = null`, so no numeric step count is available to render.
- For rapid repeated requests under identical unchanged conditions, completed responses return identical `completionResult.stepCount`; incomplete responses remain `completionResult = null`.

#### Available Response
- **Status**: `200 OK`
- **Body**:
  - `practiceAttemptId` (string)
  - `status` = `completed`
  - `stepCount` (integer, mirrors the completed chain length minus the start player)
  - `completionResult`:
    - `completedAt` (string timestamp)
    - `shortestPathLength` (integer)
    - `stepCount` (integer, `>=1`)

#### Unavailable Equivalent Response
- **Status**: `200 OK`
- **Body**:
  - `practiceAttemptId` (string)
  - `status` = `active` or `abandoned`
  - `completionResult` = `null`
  - `stepCount` remains the current in-progress chain count only and is not rendered as the completed solution-details value

### 2) Completing Submission Reveals Step Details Immediately

- **Method**: `POST`
- **Path**: `/api/practice/single-player/{practiceAttemptId}/submissions`

#### Completed Submission Response
- **Status**: `200 OK`
- **Body**:
  - `attemptStatus` = `completed`
  - `stepCount` (integer, `>=1`)
  - `completionResult.stepCount` (integer, `>=1`)
  - `completionResult.shortestPathLength` (integer)

## Policy Guarantees

- Repeated reads for unchanged completed attempt data return identical `completionResult.stepCount`.
- Invalid or incomplete attempts never expose `completionResult.stepCount`.
- Displayed count equals the authoritative completed solution path step count.
- Immediate post-completion reads reuse the same server-authored completion snapshot returned by the completing submission.

## FR Traceability Annotations

- **FR-001**: Player can request solution details.
- **FR-002/FR-003/FR-005**: Read from stored completed solution and return authoritative count through `completionResult.stepCount`.
- **FR-004**: Labeled step count display is delivered by the existing completion results panel (`Your Steps`).
- **FR-006/FR-010**: Immediate availability is satisfied by the completion submission response plus immediate same-session state reads.
- **FR-007**: Unavailable behavior maps to `completionResult = null` for non-completed attempts and scoped `404` for missing attempts.
- **FR-008/FR-009**: Read-only and repeated-read consistency guarantees.
- **FR-011/FR-012/FR-013**: The current implementation resolves the completion boundary by materializing `completionResult` during the completing submission and keeping immediate reads within the bounded 1 second window, without exposing a separate retry-specific endpoint contract.
- **FR-014**: Available response step-count contract enforces positive integer semantics (`completionResult.stepCount >= 1`).
- **FR-015**: Behavior rules and policy guarantees enforce repeated-request internal consistency for both completed and incomplete outcomes under identical unchanged conditions.

## Error Semantics

- Unauthorized or cross-session attempt access returns authorization/session errors.
- Unknown `practiceAttemptId` returns scoped not-found.
- Malformed request parameters return validation error.
