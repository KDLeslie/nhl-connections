# Data Model: View Competitive Leaderboard (UC-29)

## Entity: CompetitiveLeaderboardViewRequest

- **Description**: A single player-scoped request to load one active leaderboard view.
- **Fields**:
  - `requestId` (string, unique)
  - `requestingRole` (enum: `registered_user`, `guest_user`, `admin`)
  - `requestingPlayerId` (string, nullable)
  - `viewScope` (enum: `global`, `regional`, `seasonal`)
  - `viewQualifier` (string, nullable; region code or season identifier when applicable)
  - `requestSource` (enum: `page_open`, `view_switch`, `auto_retry`, `manual_retry`)
  - `requestedAt` (timestamp)
  - `requestOutcome` (enum: `loaded`, `empty`, `temporary_unavailable`, `forbidden`)
  - `isCurrentRequest` (boolean)
- **Validation Rules**:
  - Exactly one request is treated as `isCurrentRequest=true` for the current leaderboard page state.
  - `requestingPlayerId` is required only when personalized own-rank context is requested or may be shown.
  - `requestOutcome=forbidden` is required when the caller cannot access the leaderboard surface.
  - `viewQualifier` is required when `viewScope=regional` or `viewScope=seasonal` and omitted otherwise.
  - `admin` requests use the same read-only player-facing request shape as other roles and must not unlock a broader response schema.

## Entity: CompetitiveLeaderboardView

- **Description**: The canonical result for one leaderboard view returned to the player.
- **Fields**:
  - `viewId` (string, unique)
  - `requestId` (foreign key to `CompetitiveLeaderboardViewRequest`)
  - `viewScope` (enum: `global`, `regional`, `seasonal`)
  - `viewQualifier` (string, nullable)
  - `viewLabel` (string)
  - `rankingPolicyVersion` (string)
  - `resultState` (enum: `loaded`, `empty`, `temporary_unavailable`)
  - `generatedAt` (timestamp)
- **Validation Rules**:
  - `resultState=loaded` requires at least one `LeaderboardEntry`.
  - `resultState=empty` requires zero returned `LeaderboardEntry` items.
  - `resultState=temporary_unavailable` must not expose stale leaderboard rows as current for the active request.

## Entity: LeaderboardEntry

- **Description**: One visible leaderboard row in the returned view.
- **Fields**:
  - `entryId` (string, unique)
  - `viewId` (foreign key to `CompetitiveLeaderboardView`)
  - `rankPosition` (number)
  - `playerId` (string)
  - `playerName` (string)
  - `currentElo` (number)
  - `winCount` (number)
  - `lossCount` (number)
  - `isRequestingPlayer` (boolean)
  - `displayOrder` (number)
- **Validation Rules**:
  - Every visible entry must include `rankPosition`, `playerName`, `currentElo`, `winCount`, and `lossCount`.
  - `displayOrder` must follow the approved ranking policy for the returned result set.
  - `isRequestingPlayer=true` is allowed only when `requestingPlayerId` matches `playerId` and the entry is visible in the current rows.
  - No two entries in the same view may share the same `displayOrder`.

## Entity: OwnRankContext

- **Description**: The viewer-specific leaderboard context shown outside the visible rows when the player is signed in and recognized.
- **Fields**:
  - `contextId` (string, unique)
  - `requestId` (foreign key to `CompetitiveLeaderboardViewRequest`)
  - `playerId` (string)
  - `contextState` (enum: `highlighted_in_view`, `separate_rank_summary`, `unranked`, `not_available`)
  - `rankPosition` (number, nullable)
  - `viewScope` (enum: `global`, `regional`, `seasonal`)
  - `viewQualifier` (string, nullable)
  - `generatedAt` (timestamp)
- **Validation Rules**:
  - `contextState=highlighted_in_view` requires the matching `LeaderboardEntry` to be present and marked `isRequestingPlayer=true`.
  - `contextState=separate_rank_summary` requires `rankPosition`.
  - `contextState=unranked` must not include a fabricated `rankPosition`.
  - `contextState=not_available` is required for guest or otherwise unrecognized viewer identity.

## Entity: LeaderboardRetrievalAttempt

- **Description**: A tracked load or retry attempt for one leaderboard request.
- **Fields**:
  - `attemptId` (string, unique)
  - `requestId` (foreign key to `CompetitiveLeaderboardViewRequest`)
  - `attemptType` (enum: `initial`, `view_switch`, `auto_retry`, `manual_retry`)
  - `attemptStatus` (enum: `in_progress`, `succeeded_loaded`, `succeeded_empty`, `failed_temporary`, `forbidden`)
  - `retrySequenceNumber` (number, nullable)
  - `nextRetryDueAt` (timestamp, nullable)
  - `startedAt` (timestamp)
  - `resolvedAt` (timestamp, nullable)
- **Validation Rules**:
  - `failed_temporary` attempts must keep retry available.
  - `nextRetryDueAt` is required for `failed_temporary` when automatic retry is scheduled.
  - The first automatic retry after `failed_temporary` must be scheduled no later than 5 seconds after the failed attempt resolves.
  - Subsequent automatic retries for the same still-open view must be scheduled no later than 15 seconds after the previous failed retry resolves.
  - A later `view_switch` or retry attempt marks earlier unresolved attempts as non-current for presentation purposes.

## Entity: LeaderboardPanelState

- **Description**: The normalized player-visible leaderboard screen state after an attempt resolves.
- **Fields**:
  - `panelStateId` (string, unique)
  - `requestId` (foreign key to `CompetitiveLeaderboardViewRequest`)
  - `availability` (enum: `loading`, `loaded`, `empty`, `temporary_unavailable`)
  - `activeViewScope` (enum: `global`, `regional`, `seasonal`)
  - `activeViewQualifier` (string, nullable)
  - `stateMessageKey` (enum: `COMPETITIVE_LEADERBOARD_LOADED`, `COMPETITIVE_LEADERBOARD_EMPTY`, `COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE`)
  - `temporaryNoticeVisible` (boolean)
  - `autoRetryScheduled` (boolean)
  - `manualRetryAvailable` (boolean)
  - `emptyStateVisible` (boolean)
  - `lastUpdatedAt` (timestamp)
- **Validation Rules**:
  - `availability=loaded` requires `temporaryNoticeVisible=false` and `emptyStateVisible=false`.
  - `availability=empty` requires `emptyStateVisible=true`.
  - `availability=temporary_unavailable` requires `temporaryNoticeVisible=true`, `manualRetryAvailable=true`, and `autoRetryScheduled=true`.
  - `activeViewScope` and `activeViewQualifier` must always match the latest current request.
  - `stateMessageKey=COMPETITIVE_LEADERBOARD_LOADED` is required when `availability=loaded`.
  - `stateMessageKey=COMPETITIVE_LEADERBOARD_EMPTY` is required when `availability=empty`.
  - `stateMessageKey=COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE` is required when `availability=temporary_unavailable`.
  - Player-visible message keys for `loaded`, `empty`, and `temporary_unavailable` states must retain the same canonical meaning across accessibility and localization surfaces.

## Entity: LeaderboardOperationalEvent

- **Description**: Reviewable record for temporary retrieval failures or stale-result suppression incidents.
- **Fields**:
  - `eventId` (string, unique)
  - `requestId` (string)
  - `eventType` (enum: `leaderboard_retrieval_temporarily_unavailable`, `stale_result_suppressed`, `own_rank_context_unavailable`)
  - `viewScope` (enum: `global`, `regional`, `seasonal`)
  - `viewQualifier` (string, nullable)
  - `occurredAt` (timestamp)
  - `metadata` (object, excludes secrets)
- **Validation Rules**:
  - Operational events must not alter player-visible leaderboard ordering by themselves.
  - `stale_result_suppressed` is valid only when a non-current response is discarded in favor of a later request.
  - `leaderboard_retrieval_temporarily_unavailable` is required whenever the active request resolves to a retryable temporary failure.
  - `own_rank_context_unavailable` is required whenever a signed-in player should receive personalized context but that context cannot be shown due to a temporary retrieval issue.
  - Operational metadata must not expose secrets or internal moderation details.

## Relationships

- `CompetitiveLeaderboardViewRequest` -> `CompetitiveLeaderboardView`: one request yields one current leaderboard view outcome.
- `CompetitiveLeaderboardView` -> `LeaderboardEntry`: one-to-many visible rows.
- `CompetitiveLeaderboardViewRequest` -> `OwnRankContext`: zero-or-one personalized context result for the active view.
- `CompetitiveLeaderboardViewRequest` -> `LeaderboardRetrievalAttempt`: one-to-many attempts across initial load and retries.
- `CompetitiveLeaderboardViewRequest` -> `LeaderboardPanelState`: one final visible state per request cycle.
- `CompetitiveLeaderboardViewRequest` -> `LeaderboardOperationalEvent`: zero-to-many reviewable operational events.

## State Transitions

### Request Flow
- `received` -> `loaded`
- `received` -> `empty`
- `received` -> `temporary_unavailable`
- `received` -> `forbidden`

### Retrieval Attempt Flow
- `in_progress` -> `succeeded_loaded`
- `in_progress` -> `succeeded_empty`
- `in_progress` -> `failed_temporary`
- `failed_temporary` -> `auto_retry|manual_retry` -> `succeeded_loaded|succeeded_empty|failed_temporary`

### Own-Rank Context Flow
- `not_available`
- `highlighted_in_view`
- `separate_rank_summary`
- `unranked`

### Panel Availability Flow
- `loading`
- `loaded`
- `empty`
- `temporary_unavailable`
- `temporary_unavailable` -> `loaded|empty`

## Data Lifecycle Rules

- Persistent leaderboard standings, player ELO, and win-loss data remain durable SQLite-owned data and are only read by this feature.
- Request, attempt, panel-state, and operational-event artifacts are transient coordination records for one leaderboard interaction session.
- Ranking-policy configuration is an upstream input to this feature; this feature consumes and presents policy outputs but does not redefine them.
- Personalized own-rank context is derived per request for signed-in recognized players and is not persisted separately as a new source of truth.
- Neo4j ownership remains outside this model and continues to own NHL teammate graph validation for gameplay features unrelated to leaderboard viewing.
