# Data Model: Display Connection Metadata (UC-36)

## Entity: AcceptedConnectionMetadataSnapshot

- **Description**: The authoritative player-facing metadata snapshot captured when a connection is accepted.
- **Fields**:
  - `metadataSnapshotId` (string, unique)
  - `matchId` (string)
  - `submissionId` (string, unique)
  - `turnId` (string)
  - `acceptedPlayerId` (string)
  - `teamId` (string, nullable)
  - `teamDisplayName` (string, nullable)
  - `seasonLabel` (string, nullable)
  - `gameType` (enum: `regular_season`, `playoff`, nullable)
  - `completenessStatus` (enum: `complete`, `incomplete`)
  - `missingFields` (array of enum: `team`, `season`, `game_type`)
  - `transparencyNoticeText` (string, nullable)
  - `displayedAt` (timestamp)
- **Validation Rules**:
  - `submissionId` must map to one accepted connection.
  - `completenessStatus=complete` requires team, season, and game type to be displayable.
  - `completenessStatus=incomplete` requires at least one missing or unresolved required field.
  - `missingFields` enumerates exactly which required fields are unavailable in the stored snapshot.
  - `teamId`, `teamDisplayName`, `seasonLabel`, and `gameType` are canonical persisted snapshot fields for history replay, not illustrative examples.
  - Snapshot fields are derived from qualifying NHL game-level source records but intentionally persisted as `team + season + gameType` gameplay evidence.

## Entity: AlternateEvidenceContext

- **Description**: An additional valid metadata context that also supports the same accepted connection.
- **Fields**:
  - `alternateContextId` (string, unique)
  - `metadataSnapshotId` (string)
  - `contextOrder` (integer)
  - `teamId` (string)
  - `teamDisplayName` (string)
  - `seasonLabel` (string)
  - `gameType` (enum: `regular_season`, `playoff`)
  - `isPrimary` (boolean, fixed: `false`)
- **Validation Rules**:
  - Alternate contexts may exist only for an accepted snapshot.
  - Each alternate context must represent the same accepted connection as the linked snapshot.
  - Alternate contexts cannot replace or mutate the primary snapshot.
  - `teamId`, `teamDisplayName`, `seasonLabel`, and `gameType` are required persisted values for each alternate valid context.

## Entity: MetadataReviewFlag

- **Description**: The review record created when accepted-connection metadata is incomplete.
- **Fields**:
  - `reviewFlagId` (string, unique)
  - `metadataSnapshotId` (string, unique)
  - `flagStatus` (enum: `open`, `acknowledged`, `resolved`)
  - `reasonCode` (enum: `missing_team`, `missing_season`, `missing_game_type`, `multiple_missing_fields`)
  - `missingFields` (array of enum: `team`, `season`, `game_type`)
  - `playerNoticeRequired` (boolean, fixed: `true`)
  - `recordedAt` (timestamp)
- **Validation Rules**:
  - A review flag is required whenever `completenessStatus=incomplete`.
  - A review flag must not exist for a complete snapshot.
  - `missingFields` must align with the linked snapshot's `missingFields` values.

## Entity: LiveAcceptedMetadataResult

- **Description**: The authoritative live-turn result payload delivered to active match participants after connection acceptance.
- **Fields**:
  - `liveResultId` (string, unique)
  - `matchId` (string)
  - `submissionId` (string, unique)
  - `participantAudience` (enum: `all_active_participants`)
  - `acceptedPlayerId` (string)
  - `primaryMetadataSnapshotId` (string)
  - `alternateContextCount` (integer)
  - `transparencyNotice` (string, nullable)
  - `historyRecorded` (boolean, fixed: `true`)
  - `publishedAt` (timestamp)
- **Validation Rules**:
  - Each accepted submission produces one live accepted metadata result.
  - `transparencyNotice` is required when the linked snapshot is incomplete.
  - `alternateContextCount` must equal the number of linked alternate contexts.
  - `historyRecorded` confirms that the accepted metadata snapshot has already been persisted for historical replay when the live result is published.

## Entity: MatchHistoryMetadataEntry

- **Description**: The history-view record that replays the accepted connection metadata for later review.
- **Fields**:
  - `historyEntryId` (string, unique)
  - `matchId` (string)
  - `submissionId` (string, unique)
  - `primaryMetadataSnapshotId` (string)
  - `historyVisibility` (enum: `authorized_match_participants`, `admin_review`)
  - `retrievedAt` (timestamp, nullable)
- **Validation Rules**:
  - Every accepted connection with displayed metadata must have one history entry.
  - History entry metadata must reference the same primary snapshot used in the live accepted result.
  - `authorized_match_participants` includes players who participated in the match and are reviewing after match completion.

## Relationships

- `AcceptedConnectionMetadataSnapshot` 1:0..* `AlternateEvidenceContext`.
- `AcceptedConnectionMetadataSnapshot` 1:0..1 `MetadataReviewFlag`.
- `AcceptedConnectionMetadataSnapshot` 1:1 `LiveAcceptedMetadataResult`.
- `AcceptedConnectionMetadataSnapshot` 1:1 `MatchHistoryMetadataEntry`.
- `LiveAcceptedMetadataResult` and `MatchHistoryMetadataEntry` both reference the same accepted submission and primary metadata snapshot.

## State Transitions

### Metadata snapshot lifecycle
- `selected -> displayed_complete` when team, season, and game type are all available for the chosen primary context.
- `selected -> displayed_incomplete` when one or more required fields are missing and a transparency notice is required.
- `displayed_complete` and `displayed_incomplete` both persist as the historical snapshot for later review.

### Review-flag lifecycle
- `open -> acknowledged` when operational review begins.
- `acknowledged -> resolved` when the data-quality issue is closed.
- Review-flag state does not alter the stored historical snapshot for the accepted match event.

### View lifecycle
- Live result is published once per accepted connection.
- History retrieval reuses the stored snapshot rather than recomputing the primary context.
- Alternate-context retrieval may occur zero or more times without mutating the accepted outcome.

## Data Lifecycle Rules

- Metadata snapshots, alternate contexts, live-result payloads, and review flags are session-domain or match-domain gameplay data tied to accepted connections.
- SQLite ownership for identity/profile/social/leaderboard data remains unchanged.
- Neo4j ownership for NHL player graph and teammate-evidence metadata remains unchanged.
- Historical metadata playback uses the stored accepted snapshot as the source of truth for the match record.
