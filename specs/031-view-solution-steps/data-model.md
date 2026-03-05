# Data Model: View Number of Steps in Solution (UC-31)

## Entity: CompletedSolutionAttempt

- **Description**: Authoritative completed solo challenge attempt eligible for solution-details review.
- **Fields**:
  - `attemptId` (string, unique)
  - `sessionId` (string)
  - `playerId` (string)
  - `status` (enum: `completed`, `invalid`, `incomplete`)
  - `startPlayerId` (string)
  - `endPlayerId` (string)
  - `acceptedPathPlayerIds` (ordered array of string)
  - `completedAt` (timestamp, nullable if not completed)
  - `lastUpdatedAt` (timestamp)
- **Validation Rules**:
  - `status=completed` requires `acceptedPathPlayerIds` to represent a valid end-to-end solution.
  - `status=invalid` or `status=incomplete` cannot expose numeric step count in solution details.
  - Attempt ownership is bound to `sessionId` and `playerId`.

## Entity: SolutionStepCount

- **Description**: Derived count for a completed solution attempt used in result review.
- **Fields**:
  - `attemptId` (string)
  - `stepCount` (integer, >=1 for completed attempts)
  - `computedFromPathVersion` (timestamp/version marker)
- **Validation Rules**:
  - `stepCount` equals number of valid teammate-transition guesses in the stored completed path.
  - Single-step valid completion produces `stepCount=1`.
  - Repeated reads for unchanged attempt data must return identical `stepCount`.

## Entity: SolutionDetailsViewResult

- **Description**: Response state returned when a player requests solution details.
- **Fields**:
  - `attemptId` (string)
  - `availability` (enum: `available`, `unavailable_invalid`, `unavailable_incomplete`, `unavailable_missing`, `unavailable_timeout`)
  - `unavailableReasonCode` (enum, nullable; mirrors unavailable classification when `availability != available`)
  - `stepCount` (integer, nullable)
  - `label` (string, e.g., "Your Steps")
  - `message` (string)
  - `guidanceClass` (enum: `show_step_count`, `show_unavailable_explanation`)
  - `retrievedAt` (timestamp)
  - `requestLatencyMs` (integer)
- **Validation Rules**:
  - `availability=available` requires non-null `stepCount` and label.
  - Any `unavailable_*` value requires `stepCount=null`.
  - Any `unavailable_*` value requires `unavailableReasonCode` to equal the corresponding unavailable classification.
  - `availability=available` requires `guidanceClass=show_step_count`; unavailable outcomes require `guidanceClass=show_unavailable_explanation`.
  - Read operation is side-effect free for attempt state.

## Entity: SolutionDetailsReadAttempt

- **Description**: Runtime tracking of one solution-details retrieval request.
- **Fields**:
  - `readAttemptId` (string, unique)
  - `attemptId` (string)
  - `requestedAt` (timestamp)
  - `retryEnabled` (boolean)
  - `retryWindowMs` (integer, fixed max 1000)
  - `resolvedAt` (timestamp)
  - `outcome` (enum: `returned_available`, `returned_unavailable`)
- **Validation Rules**:
  - For this feature, `retryWindowMs` must be `<=1000`.
  - Valid-attempt responses in normal conditions target `requestLatencyMs<=500`.
  - Retry behavior must terminate with deterministic available/unavailable outcome.
  - For repeated requests under identical unchanged conditions, unavailable outcomes must preserve the same `unavailableReasonCode` and `guidanceClass` (no degradation to conflicting unavailable semantics).

## Entity: RepeatedReadConsistencyPolicy

- **Description**: Deterministic policy constraints for rapid repeated solution-details requests against unchanged attempt and dependency conditions.
- **Fields**:
  - `policyId` (string, unique)
  - `appliesWhen` (enum: `unchanged_conditions`)
  - `stableAvailableValue` (boolean, fixed true)
  - `stableUnavailableReason` (boolean, fixed true)
  - `stableGuidanceClass` (boolean, fixed true)
  - `nonDegradationRule` (string; disallows conflicting available/unavailable reason drift without condition change)
- **Validation Rules**:
  - If request-condition signature is unchanged, available responses must return identical `stepCount`.
  - If request-condition signature is unchanged and result is unavailable, repeated responses must return identical `unavailableReasonCode`.
  - If request-condition signature changes (for example data becomes readable), outcome may transition deterministically according to current state.

## Relationships

- `CompletedSolutionAttempt` 1:1 `SolutionStepCount` (for completed attempts).
- `CompletedSolutionAttempt` 1:N `SolutionDetailsReadAttempt`.
- `SolutionDetailsReadAttempt` 1:1 `SolutionDetailsViewResult`.
- `RepeatedReadConsistencyPolicy` 1:N `SolutionDetailsReadAttempt` (governs repeated-read outcome stability constraints).

## State Transitions

### Attempt lifecycle relevant to step display
- `incomplete -> completed` when end player is reached with valid path.
- `incomplete -> invalid` when validation fails terminally.
- `completed` remains immutable for solution-details view operations.

### Solution-details read lifecycle
- `requested -> retrying` when data is temporarily unreadable immediately after completion.
- `retrying -> returned_available` when completed data becomes readable within retry window.
- `retrying -> returned_unavailable` when retry window expires without readable valid step data.
- `requested -> returned_available` when data is immediately readable.
- `requested -> returned_unavailable` for invalid/incomplete/missing completion state.

## Data Lifecycle Rules

- Solution-details retrieval records are session-domain runtime telemetry and do not alter completed-attempt ownership.
- SQLite ownership for identity/profile remains unchanged.
- Neo4j ownership for NHL graph validation remains unchanged.
