# Data Model: View Optimal Solution (UC-34)

## Entity: CompletedSoloGame

- **Description**: Finished solo game result that can be used to request an optimal solution.
- **Fields**:
  - `completedGameId` (string, unique)
  - `ownerSessionId` (string)
  - `ownerRole` (enum: `guest_user`, `registered_user`)
  - `status` (enum: `completed`)
  - `startPlayerId` (string)
  - `endPlayerId` (string)
  - `completedAt` (timestamp)
- **Validation Rules**:
  - Only owner-aligned sessions may view optimal solution for `completedGameId`.
  - Optimal-solution view requests require completed status.

## Entity: OptimalSolutionPath

- **Description**: Authoritative minimum-length valid connection path between start and end players for a completed solo game.
- **Fields**:
  - `solutionId` (string, unique)
  - `completedGameId` (string)
  - `players` (ordered array of `OptimalPathStep`)
  - `minimumStepCount` (integer)
  - `retrievedAt` (timestamp)
  - `isMinimumLength` (boolean)
- **Validation Rules**:
  - `players[0].playerId` must equal `startPlayerId`.
  - `players[last].playerId` must equal `endPlayerId`.
  - Adjacent pairs must satisfy teammate validation rules.
  - `players.length - 1` must equal `minimumStepCount`.
  - Any returned path must be minimum-length even when ties exist.

## Entity: OptimalPathStep

- **Description**: One ordered player entry in optimal solution sequence.
- **Fields**:
  - `sequenceIndex` (integer, zero-based)
  - `playerId` (string)
  - `displayName` (string)
- **Validation Rules**:
  - `sequenceIndex` values are contiguous and strictly ordered.
  - Step ordering must be preserved as displayed.

## Entity: OptimalSolutionRequest

- **Description**: Player-triggered request lifecycle for view/cancel of optimal solution.
- **Fields**:
  - `requestId` (string, unique)
  - `completedGameId` (string)
  - `requestState` (enum: `requested`, `displayed`, `unavailable`, `temporary_unavailable`, `ownership_denied`, `canceled`)
  - `requestedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
  - `displayLatencyMs` (integer, nullable)
  - `failureReason` (enum: `unavailable`, `temporary_retrieval_failure`, `ownership_denied`, nullable)
  - `retryEligible` (boolean, nullable)
  - `pathContentDisclosed` (boolean, nullable)
  - `pathMetadataDisclosed` (boolean, nullable)
- **Validation Rules**:
  - Exactly one terminal state per request.
  - `temporary_unavailable` requires `retryEligible = true`.
  - `ownership_denied` requires `failureReason = ownership_denied`.
  - `ownership_denied` requires `pathContentDisclosed = false` and `pathMetadataDisclosed = false`.
  - `ownership_denied` responses must not include or derive `optimalPath`, `minimumStepCount`, `startPlayerId`, `endPlayerId`, or `solutionId`.
  - Cancel path must not mutate completed-game result data.

## Entity: OptimalSolutionFeedback

- **Description**: User-facing feedback message associated with request outcome.
- **Fields**:
  - `feedbackEventId` (string, unique)
  - `requestId` (string)
  - `feedbackType` (enum: `solution_displayed`, `solution_unavailable`, `solution_temporary_unavailable`, `solution_view_closed`)
  - `messageText` (string)
  - `shownAt` (timestamp)
- **Validation Rules**:
  - Feedback type must match request terminal state.
  - Temporary failure messaging must include manual retry guidance.

## Entity: OwnershipDeniedOutcome

- **Description**: Security outcome for non-owned completed-game requests, modeled to enforce FR-001c non-disclosure semantics.
- **Fields**:
  - `requestId` (string, unique)
  - `completedGameId` (string)
  - `outcomeCode` (enum: `ownership_denied`)
  - `messageCode` (string)
  - `pathContentDisclosed` (boolean, required `false`)
  - `pathMetadataDisclosed` (boolean, required `false`)
  - `deniedAt` (timestamp)
- **Validation Rules**:
  - `pathContentDisclosed` and `pathMetadataDisclosed` are always `false`.
  - No path-content or path-metadata fields may coexist in this outcome record.

## Entity: OptimalSolutionSLOPolicy

- **Description**: Policy-level representation of FR-015 conformance requirements for valid available-solution responses.
- **Fields**:
  - `policyId` (string, unique)
  - `metricName` (enum: `optimal_solution_display_latency`)
  - `normalOperationScope` (string)
  - `latencyThresholdMs` (integer, required `1000`)
  - `percentileTarget` (number, required `95`)
  - `evaluationWindowType` (enum: `rolling_valid_request_count`)
  - `evaluationWindowSize` (integer, required minimum `300`)
- **Validation Rules**:
  - Policy applies only to owner-authorized, existing completed-game requests with `solutionStatus = available`.
  - Requests outside normal-operation scope are excluded from conformance calculation.
  - Conformance passes when at least `percentileTarget` percent of in-scope requests satisfy `displayLatencyMs <= latencyThresholdMs` within each evaluation window.

## Entity: OptimalSolutionSLOWindowResult

- **Description**: Aggregate conformance snapshot for one FR-015 evaluation window.
- **Fields**:
  - `windowId` (string, unique)
  - `policyId` (string)
  - `windowStartAt` (timestamp)
  - `windowEndAt` (timestamp)
  - `inScopeRequestCount` (integer)
  - `meetingThresholdCount` (integer)
  - `meetingThresholdPercent` (number)
  - `conformanceStatus` (enum: `pass`, `fail`)
- **Validation Rules**:
  - `inScopeRequestCount` must be greater than or equal to policy `evaluationWindowSize`.
  - `meetingThresholdPercent` must equal `(meetingThresholdCount / inScopeRequestCount) * 100`.
  - `conformanceStatus = pass` only when `meetingThresholdPercent >= percentileTarget`.

## Relationships

- `CompletedSoloGame` 1:N `OptimalSolutionRequest`
- `CompletedSoloGame` 1:0..1 `OptimalSolutionPath`
- `OptimalSolutionPath` 1:N `OptimalPathStep`
- `OptimalSolutionRequest` 1:1 `OptimalSolutionFeedback`
- `OptimalSolutionRequest` 1:0..1 `OwnershipDeniedOutcome`
- `OptimalSolutionSLOPolicy` 1:N `OptimalSolutionSLOWindowResult`

## State Transitions

### Optimal-solution request lifecycle
- `requested -> displayed`: valid owner request and optimal solution retrieved.
- `requested -> unavailable`: no retrievable optimal solution for request context.
- `requested -> temporary_unavailable`: recoverable retrieval interruption; manual retry allowed.
- `requested -> ownership_denied`: requester is not owner; return denial outcome with mandatory non-disclosure policy.
- `requested|displayed -> canceled`: user cancel/close event.

### Result integrity rules
- View and cancel outcomes are read-only and do not alter completed-game results.
- Repeated requests for unchanged completed games must still return valid minimum-length paths.

## Data Lifecycle Rules

- Request and feedback records are session-domain runtime/result-view data.
- SQLite ownership for identity/profile/social data remains unchanged.
- Neo4j ownership for player graph/path validation data remains unchanged.
