# Data Model: View Player Profile (UC-04)

## Entity: PlayerSessionContext

- **Description**: Active access context identifying whether profile view is being requested by a registered player or guest player.
- **Fields**:
  - `sessionId` (string, unique)
  - `playerType` (enum: `registered_user`, `guest_user`)
  - `sessionStatus` (enum: `valid`, `invalid`, `expired`)
  - `accountId` (string, nullable; required for registered users)
  - `guestSessionId` (string, nullable; required for guests)
  - `validatedAt` (timestamp)
- **Validation Rules**:
  - `registered_user` requires non-null `accountId` and valid authenticated session.
  - `guest_user` requires non-null `guestSessionId` and valid guest session.
  - `sessionStatus=invalid|expired` must deny profile-summary access.

## Entity: ProfileSummarySnapshot

- **Description**: Point-in-time profile summary rendered when a player opens profile view.
- **Fields**:
  - `snapshotId` (string, unique)
  - `playerType` (enum: `registered_user`, `guest_user`)
  - `eloRating` (number)
  - `wins` (integer)
  - `losses` (integer)
  - `recentGames` (array of `RecentGameSummaryItem`)
  - `capturedAt` (timestamp)
  - `sourceStatus` (enum: `complete`, `partial`, `unavailable`)
- **Validation Rules**:
  - Registered snapshots contain current ELO, wins, losses, and up to 5 recent games.
  - Guest snapshots contain default matchmaking ELO, `wins=0`, `losses=0`, and empty `recentGames`.
  - Snapshot values remain static while the same profile view remains open.

## Entity: RecentGameSummaryItem

- **Description**: Lightweight item representing one recent game in registered-player summary.
- **Fields**:
  - `gameId` (string)
  - `playedAt` (timestamp)
  - `outcome` (enum: `win`, `loss`, `draw`, `unknown`)
  - `opponentLabel` (string)
- **Validation Rules**:
  - Maximum of 5 items in profile-summary response.
  - Items are returned newest-first by default presentation order.
  - Guests must not receive recent game items.

## Entity: ProfileRetrievalOutcome

- **Description**: Result state from attempting to retrieve profile-summary data.
- **Fields**:
  - `outcomeId` (string, unique)
  - `sessionId` (foreign key to `PlayerSessionContext`)
  - `status` (enum: `complete`, `partial`, `failed`, `denied_invalid_session`)
  - `missingFields` (string array, nullable)
  - `userMessage` (string)
  - `retrievedAt` (timestamp)
- **Validation Rules**:
  - `complete` allows full summary rendering.
  - `partial` renders available data and must identify missing fields.
  - `failed` renders unavailable/error state with retry path via refresh/revisit.
  - `denied_invalid_session` renders access-denied state with re-login/new guest session guidance.

## Entity: FullProfileHistoryView

- **Description**: Main full profile experience providing complete historical game records.
- **Fields**:
  - `accountId` (string)
  - `allGames` (array of historical game records)
  - `retrievedAt` (timestamp)
- **Validation Rules**:
  - Complete history availability applies to full profile experience, not summary snapshot.
  - Summary snapshot does not include full history payload.

## Relationships

- `PlayerSessionContext` -> `ProfileRetrievalOutcome`: one-to-many over repeated profile-open attempts.
- `ProfileRetrievalOutcome` -> `ProfileSummarySnapshot`: one-to-one for `complete` or `partial` outcomes.
- `ProfileSummarySnapshot` -> `RecentGameSummaryItem`: zero-to-many (0 for guest users, 0-5 for registered users).
- `ProfileSummarySnapshot` -> `FullProfileHistoryView`: conceptual relationship where summary is a bounded subset of full-profile history scope for registered users.

## State Transitions

### Profile Summary Request Flow
- `requested` -> `denied_invalid_session` (session invalid or expired)
- `requested` -> `complete` (all required summary data retrieved)
- `requested` -> `partial` (some summary fields missing)
- `requested` -> `failed` (retrieval service/database unavailable)

### View Freshness Flow
- `snapshot_displayed` -> `snapshot_displayed` (no explicit refresh/revisit; values unchanged)
- `snapshot_displayed` -> `snapshot_refreshed` (explicit refresh or revisit triggers new retrieval)
- `snapshot_displayed` -> `snapshot_displayed` (session expires while open; displayed snapshot remains unchanged until next explicit retrieval attempt)
- `snapshot_displayed` -> `denied_invalid_session` (first refresh/revisit after session expiry)

## Data Lifecycle Rules

- Summary data is read as a current snapshot at profile-open time.
- Snapshot data remains unchanged for the active open view until explicit refresh or revisit.
- Error and partial-data states do not mutate durable identity/profile ownership.
- Full history retrieval is scoped to main full profile view and independent of summary snapshot size limits.
