# Data Model: Explain Why a Connection Is Valid (UC-39)

## Entity: AcceptedConnectionExplanationSnapshot

- **Description**: The authoritative player-facing explanation snapshot captured when a connection is accepted.
- **Fields**:
  - `explanationSnapshotId` (string, unique)
  - `matchId` (string)
  - `submissionId` (string, unique)
  - `turnId` (string)
  - `acceptedPlayerId` (string)
  - `explanationText` (string, nullable)
  - `teamId` (string, nullable)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string, nullable)
  - `gameType` (enum: `regular_season`, `playoff`, nullable)
  - `completenessStatus` (enum: `complete`, `incomplete`)
  - `missingFields` (array of enum: `team`, `season`, `game_type`, `explanation_text`)
  - `displayedAt` (timestamp)
- **Validation Rules**:
  - Snapshot creation requires successful retrieval of the selected supporting evidence record after acceptance.
  - `submissionId` must map to one accepted connection.
  - `completenessStatus=complete` requires a readable `explanationText`, `teamDisplayName`, `seasonLabel`, and `gameType`.
  - `completenessStatus=incomplete` requires at least one missing or unresolved required field.
  - `missingFields` enumerates exactly which required explanation fields were unavailable when the snapshot was finalized.
  - The snapshot is immutable once published to players for that accepted move.
  - Explanation snapshots reuse the same persisted `team + season + gameType` evidence shape stored for accepted gameplay outcomes.

## Entity: SupportingEvidenceRecord

- **Description**: The underlying accepted teammate-evidence record selected as the source of truth for the explanation snapshot.
- **Fields**:
  - `supportingEvidenceRecordId` (string, unique)
  - `submissionId` (string)
  - `matchId` (string)
  - `acceptedPlayerId` (string)
  - `teamId` (string, nullable)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string, nullable)
  - `gameType` (enum: `regular_season`, `playoff`, nullable)
  - `retrievedAfterAcceptance` (boolean, fixed: `true`)
  - `selectedAsPrimary` (boolean)
- **Validation Rules**:
  - Exactly one supporting evidence record may be selected as primary for an accepted submission.
  - Supporting evidence records are source data for explanation snapshots and supporting-record views.
  - Retrieval failure after acceptance prevents complete snapshot creation and requires an `ExplanationWarningRecord`.
  - Source retrieval may come from game-level NHL participation records even though the accepted gameplay evidence exposed to players remains `team + season + gameType`.

## Entity: SupportingRecordView

- **Description**: A player-reviewable representation of a valid supporting record for the accepted connection.
- **Fields**:
  - `supportingRecordViewId` (string, unique)
  - `explanationSnapshotId` (string)
  - `recordOrder` (integer)
  - `isPrimary` (boolean)
  - `teamId` (string, nullable)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string, nullable)
  - `gameType` (enum: `regular_season`, `playoff`, nullable)
  - `explanationText` (string, nullable)
- **Validation Rules**:
  - Each supporting-record view must represent the same accepted connection as the linked snapshot.
  - Exactly one linked supporting-record view may have `isPrimary=true`.
  - Additional supporting-record views cannot replace or mutate the primary snapshot.

## Entity: ExplanationWarningRecord

- **Description**: The transparency-warning and operational-record entry created when explanation retrieval fails or is incomplete after validation.
- **Fields**:
  - `warningRecordId` (string, unique)
  - `explanationSnapshotId` (string, unique)
  - `warningType` (enum: `explanation_unavailable`, `explanation_incomplete`)
  - `warningText` (string)
  - `issueStatus` (enum: `open`, `acknowledged`, `resolved`)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - A warning record is required whenever the accepted explanation cannot be shown completely after validation.
  - `warningText` must state that the move remains accepted.
  - Warning-record state changes must not alter the stored accepted explanation snapshot.

## Entity: LiveAcceptedExplanationResult

- **Description**: The authoritative live-turn result payload delivered to active match participants after connection acceptance.
- **Fields**:
  - `liveResultId` (string, unique)
  - `matchId` (string)
  - `submissionId` (string, unique)
  - `participantAudience` (enum: `all_active_participants`)
  - `acceptedPlayerId` (string)
  - `primaryExplanationSnapshotId` (string)
  - `additionalSupportingRecordCount` (integer)
  - `warningText` (string, nullable)
  - `historyRecorded` (boolean, fixed: `true`)
  - `nextTurnReady` (boolean, fixed: `true`)
  - `publishedAt` (timestamp)
- **Validation Rules**:
  - Each accepted submission produces one live accepted explanation result.
  - `warningText` is required when the linked snapshot is incomplete or explanation retrieval failed post-validation.
  - `additionalSupportingRecordCount` must equal the number of non-primary linked supporting-record views.
  - `historyRecorded` confirms the accepted explanation snapshot has already been persisted for historical replay.
  - `nextTurnReady=true` confirms explanation publication does not block authoritative next-turn progression for the accepted move.

## Entity: MatchHistoryExplanationEntry

- **Description**: The history-view record that replays the accepted explanation for later review.
- **Fields**:
  - `historyEntryId` (string, unique)
  - `matchId` (string)
  - `submissionId` (string, unique)
  - `primaryExplanationSnapshotId` (string)
  - `historyVisibility` (enum: `authorized_match_participants`, `admin_review`)
  - `retrievedAt` (timestamp, nullable)
- **Validation Rules**:
  - Every accepted connection with a live explanation outcome must have one history entry.
  - History explanation must reference the same primary snapshot used in the live accepted result.
  - `authorized_match_participants` includes players who participated in the match and are reviewing later.

## Relationships

- `AcceptedConnectionExplanationSnapshot` 1:1 `SupportingRecordView` where one linked record is primary.
- `SupportingEvidenceRecord` 1:1 `AcceptedConnectionExplanationSnapshot` where one linked evidence record is selected as primary.
- `SupportingEvidenceRecord` 1:1 `SupportingRecordView` for the player-reviewable rendering of that evidence.
- `AcceptedConnectionExplanationSnapshot` 1:0..* `SupportingRecordView` for additional valid supporting records.
- `AcceptedConnectionExplanationSnapshot` 1:0..1 `ExplanationWarningRecord`.
- `AcceptedConnectionExplanationSnapshot` 1:1 `LiveAcceptedExplanationResult`.
- `AcceptedConnectionExplanationSnapshot` 1:1 `MatchHistoryExplanationEntry`.
- `LiveAcceptedExplanationResult` and `MatchHistoryExplanationEntry` both reference the same accepted submission and primary explanation snapshot.

## State Transitions

### Explanation snapshot lifecycle
- `selected -> displayed_complete` when explanation text plus shared team, season, and game type are all available for the chosen primary supporting record.
- `selected -> displayed_incomplete` when one or more required explanation fields are missing and a transparency warning is required.
- `displayed_complete` and `displayed_incomplete` both persist as the historical explanation snapshot for later review.

### Warning lifecycle
- `open -> acknowledged` when operational review begins.
- `acknowledged -> resolved` when the explanation issue is closed.
- Warning-record state does not alter the accepted outcome or stored historical snapshot.

### View lifecycle
- Live result is published once per accepted connection.
- Additional supporting-record retrieval may occur zero or more times without mutating the accepted outcome.
- History retrieval reuses the stored snapshot rather than recomputing a replacement explanation.
- Requests for additional supporting records or history explanation may return an explicit empty result when no additional supporting records exist beyond the primary snapshot.

## Data Lifecycle Rules

- Explanation snapshots, supporting-record views, live-result payloads, and warning records are session-domain or match-domain gameplay data tied to accepted connections.
- SQLite ownership for identity/profile/social/leaderboard data remains unchanged.
- Neo4j ownership for NHL player graph and teammate-evidence data remains unchanged.
- Historical explanation replay uses the stored accepted snapshot as the source of truth for the match record.
