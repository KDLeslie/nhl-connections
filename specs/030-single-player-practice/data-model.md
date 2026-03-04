# Data Model: Connect Two Random NHL Players in Single-Player Practice (UC-30)

## Entity: PracticeChallenge

- **Description**: A generated single-player challenge pairing a random start player and end player with known solvability metadata.
- **Fields**:
  - `challengeId` (string, unique)
  - `startPlayerId` (string)
  - `endPlayerId` (string)
  - `shortestPathLength` (integer, >0)
  - `generatedAt` (timestamp)
  - `generationStatus` (enum: `ready`, `failed`)
  - `generationFailureReason` (string, nullable)
- **Validation Rules**:
  - `startPlayerId` must not equal `endPlayerId`.
  - `shortestPathLength` must be available for `ready` challenges.
  - `failed` challenges must include `generationFailureReason`.

## Entity: GenerationAttempt

- **Description**: One startup attempt to generate and validate a playable challenge pair.
- **Fields**:
  - `attemptId` (string, unique)
  - `sessionId` (string)
  - `attemptIndex` (integer, 1..3)
  - `startedAt` (timestamp)
  - `completedAt` (timestamp, nullable)
  - `result` (enum: `success`, `failed_data`, `failed_timeout`)
  - `durationMs` (integer)
- **Validation Rules**:
  - At most 3 automatic attempts per startup initiation.
  - `failed_timeout` applies when generation/validation exceeds 15,000 ms.

## Entity: PracticeAttempt

- **Description**: Session-scoped user interaction with one challenge.
- **Fields**:
  - `practiceAttemptId` (string, unique)
  - `sessionId` (string)
  - `challengeId` (string)
  - `status` (enum: `active`, `completed`, `abandoned`)
  - `currentPlayerId` (string)
  - `stepCount` (integer, >=0)
  - `createdAt` (timestamp)
  - `completedAt` (timestamp, nullable)
  - `abandonedAt` (timestamp, nullable)
- **Validation Rules**:
  - `currentPlayerId` initializes to `startPlayerId`.
  - `stepCount` increments only on accepted submissions.
  - Completed and abandoned attempts are discarded at session end.

## Entity: ConnectionSubmission

- **Description**: A single player-submitted candidate connection for an active attempt.
- **Fields**:
  - `submissionId` (string, unique)
  - `practiceAttemptId` (string)
  - `submittedText` (string)
  - `canonicalPlayerId` (string, nullable until recognized)
  - `submittedAt` (timestamp)
  - `outcome` (enum: `accepted`, `rejected_invalid_player`, `rejected_not_teammate`, `rejected_repeated_player`, `rejected_dependency_unavailable`)
  - `reasonCategory` (enum, required for rejected outcomes: `invalid_player`, `not_teammate`, `repeated_player`, `dependency_unavailable`)
  - `nextStepCode` (enum, required for rejected outcomes: `submit_recognized_player`, `submit_valid_teammate`, `submit_new_player`, `retry_submission`)
  - `progressUnchanged` (boolean, required for rejected outcomes, fixed: true)
  - `outcomeMessage` (string, required)
- **Validation Rules**:
  - `accepted` requires recognized player and valid teammate relation from current player.
  - Rejected outcomes must not mutate `currentPlayerId`, chain, or `stepCount`.
  - Repeated players in current chain are rejected as `rejected_repeated_player`.
  - Dependency-unavailable outcomes require retry guidance and unchanged progress.
  - Rejected outcomes MUST include `reasonCategory`, `nextStepCode`, and `progressUnchanged=true` to satisfy FR-008a structured rejection semantics.

## Entity: ConnectionChain

- **Description**: Ordered accepted players from start through current progress.
- **Fields**:
  - `practiceAttemptId` (string)
  - `orderedPlayerIds` (array of string)
  - `lastUpdatedAt` (timestamp)
- **Validation Rules**:
  - Starts with `startPlayerId`.
  - Appends exactly one player per accepted submission.
  - Must not contain duplicates under UC-30 clarified policy.

## Entity: InProgressDisplayState

- **Description**: Normative display-state payload for active attempts.
- **Fields**:
  - `practiceAttemptId` (string)
  - `startPlayerId` (string)
  - `endPlayerId` (string)
  - `currentPlayerId` (string)
  - `acceptedChainPlayerIds` (array of string)
  - `stepCount` (integer, >=0)
  - `capturedAt` (timestamp)
- **Validation Rules**:
  - Active attempt display state MUST always include all fields above (FR-018).
  - On startup success, `currentPlayerId` equals `startPlayerId`.

## Entity: CompletionResult

- **Description**: Final result payload shown when End Player is reached.
- **Fields**:
  - `practiceAttemptId` (string, unique)
  - `stepCount` (integer)
  - `shortestPathLength` (integer)
  - `completedAt` (timestamp)
- **Validation Rules**:
  - Created only when accepted submission equals `endPlayerId`.
  - `shortestPathLength` revealed only after completion.

## Relationships

- `PracticeChallenge` 1:N `GenerationAttempt` (startup path).
- `PracticeChallenge` 1:N `PracticeAttempt` (session interactions).
- `PracticeAttempt` 1:N `ConnectionSubmission`.
- `PracticeAttempt` 1:1 `ConnectionChain`.
- `PracticeAttempt` 1:0..1 `CompletionResult`.

## State Transitions

### Challenge startup
- `generation_pending -> ready` when a valid pair and confirmable path are produced within timeout.
- `generation_pending -> failed` after 3 failed attempts or timeout failure path.

### Practice attempt lifecycle
- `active -> completed` when accepted submission equals End Player.
- `active -> abandoned` when user exits/cancels.

### Submission lifecycle
- `received -> accepted` when recognized + teammate-valid + non-repeated.
- `received -> rejected_invalid_player` when unrecognized.
- `received -> rejected_not_teammate` when recognized but invalid edge.
- `received -> rejected_repeated_player` when already in chain.
- `received -> rejected_dependency_unavailable` when submission-time recognition/teammate validation dependencies are temporarily unavailable.

## Data Lifecycle Rules

- Practice runtime entities are session-domain data and are not retained after session end.
- SQLite ownership for identity/profile is unchanged.
- Neo4j ownership for NHL graph relationship validation is unchanged.
