# Contract: Competitive Leaderboard View Interface (UC-29)

## Purpose

Define externally visible behavior for loading one competitive leaderboard view, switching among available views, returning signed-in own-rank context when available, handling empty filters, and recovering from temporary retrieval failures with both automatic and manual retry.

## Roles

- `registered_user`: may retrieve leaderboard content and may receive personalized own-rank context when signed in and recognized.
- `guest_user`: may retrieve leaderboard content but never receives personalized own-rank context.
- `admin`: no new privileged leaderboard-management or moderation interface is introduced by this feature.

## Operations

### 1) Get Competitive Leaderboard View

- **Method**: `GET`
- **Path**: `/api/leaderboards/competitive`
- **Caller Role**: `registered_user`, `guest_user`, or `admin` within the standard player-facing leaderboard surface

#### Query Parameters

- `scope` (`global` | `regional` | `seasonal`)
- `qualifier` (string, required for `regional` and `seasonal`; omitted for `global`)
- `source` (`page_open` | `view_switch` | `auto_retry` | `manual_retry`)

#### Success Response: Populated Leaderboard

- **Status**: `200 OK`
- **Body**:
  - `scope` (string)
  - `qualifier` (string, nullable)
  - `panelState` = `loaded`
  - `stateMessageKey` = `COMPETITIVE_LEADERBOARD_LOADED`
  - `rankingPolicy` (string)
  - `entries` (array of leaderboard rows)
  - `ownRankContext` (object, optional)
  - `temporaryNoticeVisible` = `false`
  - `emptyStateVisible` = `false`
  - `generatedAt` (timestamp)

#### Leaderboard Row Shape

- `rankPosition` (number)
- `playerId` (string)
- `playerName` (string)
- `currentElo` (number)
- `winCount` (number)
- `lossCount` (number)
- `isRequestingPlayer` (boolean)

#### Own Rank Context Shape

- `contextState` (`highlighted_in_view` | `separate_rank_summary` | `unranked`)
- `rankPosition` (number, nullable)

#### Success Response: Empty Leaderboard View

- **Status**: `200 OK`
- **Body**:
  - `scope` (string)
  - `qualifier` (string, nullable)
  - `panelState` = `empty`
  - `stateMessageKey` = `COMPETITIVE_LEADERBOARD_EMPTY`
  - `entries` = `[]`
  - `ownRankContext` (object, optional)
  - `emptyStateVisible` = `true`
  - `temporaryNoticeVisible` = `false`
  - `availableFallbackViews` (array of view descriptors)
  - `generatedAt` (timestamp)

#### Temporary Retrieval Failure Response

- **Status**: `503 Service Unavailable`
- **Body**:
  - `scope` (string)
  - `qualifier` (string, nullable)
  - `status` = `temporary_unavailable`
  - `panelState` = `temporary_unavailable`
  - `stateMessageKey` = `COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE`
  - `messageCode` = `COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE`
  - `message` (string)
  - `retryable` = `true`
  - `autoRetryScheduled` = `true`
  - `nextAutoRetrySeconds` (number, `<=5`)
  - `manualRetryAvailable` = `true`

#### Access Rejected Response

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `COMPETITIVE_LEADERBOARD_FORBIDDEN`
  - `message` (string)

## Behavioral Guarantees

- Every populated leaderboard row includes rank, player name, current ELO, and win-loss record.
- Returned rows follow the approved ranking policy order for the requested view.
- The ranking policy is an upstream input to this feature; this interface consumes that policy output and does not redefine ranking or moderation rules.
- For a signed-in recognized player:
  - visible in current rows -> return `ownRankContext.contextState=highlighted_in_view` and mark the matching row `isRequestingPlayer=true`
  - outside visible rows -> return `ownRankContext.contextState=separate_rank_summary` with `rankPosition`
  - not qualified -> return `ownRankContext.contextState=unranked`
- For guests or viewers without recognized player identity, `ownRankContext` is omitted and no row may be marked `isRequestingPlayer=true`.
- Empty leaderboard views must preserve access to at least one other available fallback view.
- Temporary failures must expose both automatic and manual retry and must not present stale leaderboard data as current for the active request.
- Temporary-unavailable and empty-state responses must use canonical message keys so accessibility and localization review can confirm consistent state meaning.
- If multiple requests overlap because of filter switching or retry, only the newest request may be presented as current.

## Quantified Policy Rules

- At least one automatic retry must be scheduled within 5 seconds after a temporary failure while the leaderboard surface remains open.
- Subsequent automatic retries while the same view remains temporarily unavailable must not wait longer than 15 seconds between failed retry results.
- Manual retry must remain available whenever the leaderboard is in `temporary_unavailable` state.
- Exact tie-breaker logic is upstream policy, but the response order must remain stable for the same returned result set.
- `admin` receives no broader leaderboard data through this feature than the player-facing output already defined here.

## Access and Security Semantics

- Leaderboard viewing is read-only.
- `registered_user` and `guest_user` may access the standard player-facing leaderboard surface when available.
- Personalized own-rank context requires a signed-in recognized player identity.
- `admin` access is limited to the same player-facing, read-only leaderboard surface defined for other roles unless a separate feature expands that scope.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.
- This feature does not expose administrative moderation controls or hidden operational ranking signals.

## FR Traceability Annotations

- **FR-001 / FR-001a / FR-001b**: One view request returns ordered leaderboard rows with the required visible fields.
- **FR-002 / FR-002a / FR-002b / FR-002c**: View switching is supported through the same retrieval contract, only the newest request is current, and qualifier rules are explicit for regional and seasonal views.
- **FR-003 / FR-003a / FR-003b / FR-003c**: Signed-in own-rank context supports highlighted, separate-rank, and unranked outcomes.
- **FR-004 / FR-004a**: Current-view results replace temporary failure state only when the active request succeeds.
- **FR-005 / FR-005a / FR-005b / FR-005c**: Temporary-unavailable behavior exposes both retry modes and suppresses conflicting or stale outcomes.
- **FR-006 / FR-006a**: Empty filters return explicit empty-state behavior with fallback-view access.
- **FR-007 / FR-008 / FR-008a**: Response order remains stable and consistent with the approved ranking policy, and loaded/empty/temporary-unavailable states expose canonical wording keys for accessibility and localization review.
- **FR-009 / FR-009a / FR-009b**: Read-only role scope and signed-in personalization gating are enforced.

## Error Semantics

- Invalid or expired authenticated session for a signed-in viewer: authentication or access-denied response through existing session rules.
- Caller lacks access to the leaderboard surface: `403 Forbidden`.
- Requested leaderboard qualifier is syntactically invalid: validation error through existing request-validation rules.
- Leaderboard retrieval dependency temporarily unavailable: `503 Service Unavailable` with both retry paths enabled.
- Non-current stale response arrives after a newer request: suppress stale output and keep the newer request state current.
