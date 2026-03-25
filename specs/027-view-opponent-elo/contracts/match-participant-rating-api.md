# Contract: Match Participant Rating View Interface (UC-27)

## Purpose

Define externally visible behavior for retrieving current match participant rating context, including ranked exact display, non-ranked or privacy-restricted `rating hidden` display, provisional or unrated labeling, temporary-unavailable retry behavior, and match-scoped access control.

## Roles

- `registered_user`: may retrieve policy-permitted participant rating context only for a match they are currently part of.
- `guest_user`: may retrieve policy-permitted participant rating context only for a match they are currently part of when that match allows guest participation.
- `admin`: no new live roster-view override or spectator-facing rating surface is introduced by this feature.

## Operations

### 1) Get Current Match Participant Rating Context

- **Method**: `GET`
- **Path**: `/api/matches/{matchId}/participants/ratings`
- **Caller Role**: `registered_user` or `guest_user` with valid current-match session context

#### Query Parameters

- `phase` (`pre_match` | `in_match`)
- `source` (`roster_open` | `panel_open` | `panel_refresh` | `manual_retry` | `auto_retry` | `reconnect_reload`)

#### Required Headers

- `x-match-participant-id`: current participant identifier for the caller inside the referenced match
- `x-session-id`: required for `registered_user` callers
- `x-player-role`: must be `guest_user` for guest callers
- `x-guest-session-id`: required for `guest_user` callers

#### Example Registered Request

```http
GET /api/matches/match-123/participants/ratings?phase=pre_match&source=roster_open
x-session-id: session-registered
x-match-participant-id: participant-registered
```

#### Example Guest Request

```http
GET /api/matches/match-123/participants/ratings?phase=in_match&source=panel_open
x-player-role: guest_user
x-guest-session-id: guest-session-123
x-match-participant-id: participant-guest
```

#### Success Response: Full Rating Context Loaded

- **Status**: `200 OK`
- **Body**:
  - `matchId` (string)
  - `phase` (string)
  - `panelState` = `loaded`
  - `visibilityPolicy` (`ranked_exact_display` | `restricted_rating_hidden`)
  - `participants` (array of participant rating items)
  - `temporaryNoticeVisible` = `false`
  - `autoRetryScheduled` = `false`
  - `manualRetryAvailable` = `false`
  - `generatedAt` (timestamp)

#### Participant Rating Item Shape

- `participantId` (string)
- `displayName` (string)
- `ratingState` (`exact_rating` | `provisional_unrated` | `rating_hidden` | `temporarily_unavailable`)
- `stateLabelKey` (`EXACT_RATING` | `PROVISIONAL_OR_UNRATED` | `RATING_HIDDEN` | `RATING_TEMPORARILY_UNAVAILABLE`)
- `exactEloRating` (number, nullable)
- `policyReason` (`ranked_exact_display` | `non_ranked_restriction` | `privacy_restriction` | `no_established_rating` | `retrieval_temporarily_unavailable`)

#### Success Response: Partial Rating Context Loaded

- **Status**: `206 Partial Content`
- **Body**:
  - `matchId` (string)
  - `phase` (string)
  - `visibilityPolicy` (`ranked_exact_display` | `restricted_rating_hidden`)
  - `panelState` = `partial_success`
  - `participants` (array of participant rating items, including `temporarily_unavailable` state for affected participants)
  - `temporaryNoticeVisible` = `true`
  - `autoRetryScheduled` = `true`
  - `manualRetryAvailable` = `true`
  - `generatedAt` (timestamp)

#### Temporary Retrieval Failure Response

- **Status**: `503 Service Unavailable`
- **Body**:
  - `matchId` (string)
  - `phase` (string)
  - `status` = `temporary_unavailable`
  - `panelState` = `temporarily_unavailable`
  - `messageCode` = `MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE`
  - `message` (string)
  - `retryable` = `true`
  - `autoRetryScheduled` = `true`
  - `manualRetryAvailable` = `true`

#### Access Rejected Response

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `MATCH_PARTICIPANT_RATINGS_FORBIDDEN`
  - `message` (string)

#### Role Matrix

| Caller | Allowed | Notes |
|--------|---------|-------|
| `registered_user` current participant | Yes | Receives only policy-permitted roster context for the current match |
| `guest_user` current participant in guest-enabled match | Yes | Requires valid `x-player-role=guest_user` and `x-guest-session-id` |
| `registered_user` or `guest_user` outside current match | No | Rejected by match-scoped participant authorization |
| `admin` | No | UC-27 does not add a live spectator or override path |

## Behavioral Guarantees

- The interface returns rating context only for participants who are current members of the referenced match roster.
- In ranked modes without privacy restriction, participants with established ratings receive `ratingState=exact_rating` and include `exactEloRating`.
- In non-ranked or privacy-restricted modes, participants who would otherwise receive an exact rating instead receive `ratingState=rating_hidden` and must not receive `exactEloRating`.
- Participants without an established rating receive `ratingState=provisional_unrated` and must not receive `exactEloRating`.
- Temporary retrieval issues may return either a full-request `503 Service Unavailable` outcome or a `206 Partial Content` outcome where only affected participants are marked `temporarily_unavailable`.
- Temporary failures must keep participant names and retry controls usable, schedule the first automatic retry within 5 seconds of the failed result, and continue automatic retries at intervals of no more than 15 seconds while the roster or panel remains open and affected participants remain temporarily unavailable.
- Partial-success outcomes must keep current available participant states visible, mark affected participants as `temporarily_unavailable`, and keep the panel-level temporary-unavailable notice visible until all affected participants recover or the panel closes.
- Every participant item must include a canonical `stateLabelKey` so accessible and localized presentation preserves the same state meaning across roster and participant-panel surfaces.
- Reconnect-triggered reload uses the same request contract and must return policy-compliant current roster state rather than stale cached values.
- The interface is read-only and must not create, update, or recalculate any participant ELO.

## Quantified Policy Rules

- Exact opponent ELO is shown only in ranked modes when privacy restriction does not apply.
- Restricted-mode display always uses `rating_hidden`; no tiers, ranges, or masked numeric outputs are permitted.
- Exact ELO must never be returned for participants outside the current match roster.
- Temporary-unavailable responses must keep the roster usable and expose both automatic and manual retry.
- Temporary-unavailable responses must show the first automatic retry within 5 seconds of failure and must not wait longer than 15 seconds between automatic retries while affected participant states remain unresolved and the panel stays open.
- Participant rating states must remain attached to the correct participant identity across refreshes, retries, and reconnect reloads.

## Access and Security Semantics

- Match-scoped authorization is mandatory; callers may retrieve participant rating context only for a match they currently belong to.
- `guest_user` may receive only the same policy-permitted participant context as other allowed participants in that same match and no broader rating access.
- `admin` gains no new live participant-rating visibility path through this feature.
- No public, spectator, or non-match roster surface for opponent ELO is introduced by this feature.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.

## FR Traceability Annotations

- **FR-001 / FR-001a / FR-001b / FR-013 / FR-013a**: The request is match-scoped, roster-triggered, protects loading-state correctness, and must keep returned rating states aligned to the correct participant identity even when roster membership changes.
- **FR-002 / FR-003**: Ranked-mode exact rating display is limited to current match participants only.
- **FR-004**: Participants without established ratings receive `provisional_unrated`.
- **FR-005 / FR-006**: Non-ranked or privacy-restricted contexts return `rating_hidden` and suppress exact ELO.
- **FR-007 / FR-007a / FR-008 / FR-008a**: Temporary-unavailable responses expose player-visible notice behavior, partial-success panel behavior, and quantified automatic-plus-manual retry semantics.
- **FR-009 / FR-010**: Partial availability and cross-surface consistency are supported without presenting stale or mismatched values.
- **FR-011 / FR-012 / FR-014 / FR-015 / FR-016**: The interface is read-only, scope-limited to current match participants, aligned with operational-incident requirements, and preserves accessible, canonical player-visible state wording without exposing hidden values.

## Error Semantics

- Invalid or expired authenticated session: authentication or access-denied response.
- Caller is not a participant in the referenced current match: `403 Forbidden`.
- Match roster not currently available: retryable temporary-unavailable response if caused by transient backend dependency failure; otherwise access-denied or not-found behavior through existing match-session rules.
- Participant rating retrieval dependency temporarily unavailable: `503 Service Unavailable` or `206 Partial Content` with participant-specific `temporarily_unavailable` states and both retry paths enabled.
- Visibility-policy evaluation failure: retryable temporary-unavailable response without exposing any exact hidden values.
