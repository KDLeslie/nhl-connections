# Data Model: View Full Connection Path (UC-33)

## Entity: CompletedConnectionAttempt

- **Description**: Completed solo challenge attempt that may expose full-path review data.
- **Fields**:
  - `attemptId` (string, unique)
  - `ownerSessionId` (string)
  - `ownerRole` (enum: `guest_user`, `registered_user`)
  - `status` (enum: `completed_valid`, `completed_invalid`, `completed_incomplete`)
  - `startPlayerId` (string)
  - `endPlayerId` (string)
  - `completedAt` (timestamp)
  - `lastViewedAt` (timestamp, nullable)
- **Validation Rules**:
  - Only owner-aligned sessions can request full-path view for an `attemptId`.
  - Full-path display eligibility requires `status = completed_valid` and retrievable path data.

## Entity: FullConnectionPath

- **Description**: Authoritative ordered sequence linking start player to end player for a valid completed attempt.
- **Fields**:
  - `pathId` (string, unique)
  - `attemptId` (string)
  - `players` (ordered array of `PathStepPlayer`)
  - `isAuthoritative` (boolean)
  - `retrievedAt` (timestamp)
  - `fullSequenceVisible` (boolean)
  - `orderIndicatorMode` (enum: `explicit_sequence_index`)
- **Validation Rules**:
  - `players[0].playerId` must equal `startPlayerId` from linked attempt.
  - `players[last].playerId` must equal `endPlayerId` from linked attempt.
  - No missing or inserted players relative to stored authoritative order.
  - `fullSequenceVisible` must be `true` for the baseline full-path view (FR-005b).
  - `orderIndicatorMode` must be explicit for every displayed step (FR-005b).
  - Path is read-only in this feature; view/cancel actions cannot mutate `players`.

## Entity: PathStepPlayer

- **Description**: Display-ready step entry for one player in the full connection path.
- **Fields**:
  - `playerId` (string)
  - `displayName` (string)
  - `teamContext` (string)
  - `overlapSeasonContext` (string)
  - `sequenceIndex` (integer, zero-based)
- **Validation Rules**:
  - `sequenceIndex` values must be contiguous and ordered.
  - Each step must include player name + teammate context (team and overlap season).

## Entity: PathViewRequest

- **Description**: User-initiated request lifecycle for opening/closing full path display.
- **Fields**:
  - `requestId` (string, unique)
  - `attemptId` (string)
  - `requestState` (enum: `requested`, `displayed`, `canceled`, `unavailable_invalid_or_incomplete`, `temporary_unavailable`)
  - `requestedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
  - `displayLatencyMs` (integer, nullable)
  - `failureReason` (enum: `invalid_or_incomplete`, `temporary_retrieval_failure`, nullable)
  - `attemptEligibilityUnchanged` (boolean, nullable)
  - `retryEligible` (boolean, nullable)
  - `interruptionRecoverable` (boolean, nullable)
- **Validation Rules**:
  - Exactly one terminal state per `requestId`.
  - For valid displayed outcomes, `displayLatencyMs` is measured from `requestedAt` to render-ready display.
  - `temporary_unavailable` is valid only when `failureReason = temporary_retrieval_failure`, `attemptEligibilityUnchanged = true`, `retryEligible = true`, and `interruptionRecoverable = true` (FR-014a).
  - Invalid/incomplete unavailable outcomes must not be labeled temporary-unavailable.

## Entity: PathViewFeedback

- **Description**: User-visible feedback event corresponding to path-view request outcome.
- **Fields**:
  - `feedbackEventId` (string, unique)
  - `requestId` (string)
  - `feedbackType` (enum: `path_displayed`, `path_unavailable_invalid_or_incomplete`, `path_temporary_unavailable`, `path_view_closed`)
  - `messageText` (string)
  - `shownAt` (timestamp)
- **Validation Rules**:
  - Feedback type must match resolved request state.
  - Temporary retrieval failures must return distinct `path_temporary_unavailable` messaging plus retry guidance.

## Relationships

- `CompletedConnectionAttempt` 1:0..1 `FullConnectionPath`.
- `FullConnectionPath` 1:N `PathStepPlayer`.
- `CompletedConnectionAttempt` 1:N `PathViewRequest`.
- `PathViewRequest` 1:1 `PathViewFeedback`.

## State Transitions

### Path view request lifecycle
- `requested -> displayed` when valid owned attempt path is retrieved successfully.
- `requested -> unavailable_invalid_or_incomplete` when attempt is invalid/incomplete or lacks valid full path.
- `requested -> temporary_unavailable` when retrieval interruption is recoverable and eligibility is unchanged.
- `requested|displayed -> canceled` when player cancels/closes path view.

### Attempt/view interaction rules
- Valid `displayed` requests do not change attempt completion status or path data.
- `canceled` and unavailable outcomes are non-mutating; they only change view state.
- Repeated requests for unchanged valid attempts must return identical path content.

## Data Lifecycle Rules

- Path-view request/feedback records are session-domain runtime/result-view data.
- SQLite ownership for identity/profile/account data remains unchanged.
- Neo4j ownership for NHL player graph/path data remains unchanged.
