# Contract: Competitive Rating Interface (UC-25)

## Purpose

Define externally visible behavior for ensuring a registered player's persistent ELO exists, retrieving an already initialized ELO, handling guest restriction, and distinguishing temporary-unavailable profile access from ranked-entry blocking.

## Roles

- `registered_user`: authenticated account holder who may initialize and view only their own persistent ELO.
- `guest_user`: may call the eligibility/ensure path only to receive an account-required restriction and must not receive persistent ELO creation or retrieval.
- `admin`: no new player-facing rating-management path is introduced by this feature.

## Operations

### 1) Ensure Competitive Rating Exists

- **Method**: `POST`
- **Path**: `/api/competitive-rating/ensure`
- **Caller Role**: `registered_user` or `guest_user` with session context

#### Request Body

- `requestedContext` (`competitive_profile` | `ranked_queue` | `ranked_match`)

#### Success Response: Existing Rating Reused

- **Status**: `200 OK`
- **Body**:
  - `status` = `existing_rating`
  - `requestedContext` (string)
  - `eloRating` (number)
  - `contextAccessAllowed` = `true`
  - `messageCode` = `NONE`
  - `initializedAt` (timestamp)

#### Success Response: Baseline Rating Created

- **Status**: `201 Created`
- **Body**:
  - `status` = `baseline_created`
  - `requestedContext` (string)
  - `eloRating` (number)
  - `contextAccessAllowed` = `true`
  - `messageCode` = `NONE`
  - `initializedAt` (timestamp)

#### Guest Restriction Response

- **Status**: `403 Forbidden`
- **Body**:
  - `status` = `guest_restricted`
  - `requestedContext` (string)
  - `messageCode` = `ACCOUNT_REQUIRED`
  - `message` (string)
  - `contextAccessAllowed` = `false`

#### Temporary Storage Unavailable Response

- **Status**: `503 Service Unavailable`
- **Body**:
  - `status` = `temporary_unavailable`
  - `requestedContext` (string)
  - `messageCode` = `RANKING_TEMPORARILY_UNAVAILABLE`
  - `message` (string)
  - `reason` (`storage_unavailable` | `existing_record_invalid`)
  - `retryable` = `true`
  - `contextAccessAllowed` (boolean)
  - `rankedEntryBlocked` (boolean)

#### Behavioral Guarantees

- The ensure operation creates a baseline ELO only when no persistent ELO exists for the requesting account.
- Repeated ensure requests for the same account must end with one persistent ELO record and one final stored rating value.
- `requestedContext=competitive_profile` may return `temporary_unavailable` with `contextAccessAllowed=true` so the warning can be shown without granting ranked play.
- `requestedContext=ranked_queue` or `requestedContext=ranked_match` must return `temporary_unavailable` with `contextAccessAllowed=false` and `rankedEntryBlocked=true`.
- Guest requests never create a persistent ELO.
- If an existing ELO record is present but unreadable or missing required rating data, the ensure operation must return a temporary-unavailable outcome and must not replace that record with a fresh baseline.
- `reason` must distinguish ordinary storage unavailability from invalid existing-rating data so the temporary-unavailable condition is reviewable and traceable.

### 2) Get Current Competitive Rating

- **Method**: `GET`
- **Path**: `/api/competitive-rating`
- **Caller Role**: `registered_user` with valid authenticated session

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `eloRating` (number)
  - `visibleContexts` (array containing `competitive_profile`, `ranked_queue`, `ranked_match`)
  - `initializedAt` (timestamp)
  - `lastRetrievedAt` (timestamp)

#### Guest Access Rejected

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `COMPETITIVE_RATING_ACCOUNT_REQUIRED`
  - `message` (string)

#### Missing Rating Response

- **Status**: `409 Conflict`
- **Body**:
  - `errorCode` = `COMPETITIVE_RATING_NOT_INITIALIZED`
  - `message` (string)
  - `nextAction` = `call_ensure`

#### Existing Rating Temporarily Unavailable

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE`
  - `message` (string)
  - `reason` (`storage_unavailable` | `existing_record_invalid`)
  - `retryable` = `true`

## Quantified Policy Rules

- Each account may own at most one persistent ELO record.
- The same stored ELO must be returned consistently across competitive profile, ranked queue, and active ranked match context until a separate rating-update feature changes it.
- Guest users receive no persistent ELO payloads.
- During temporary first-time persistence failures, ranked queue and ranked match entry remain blocked until persistence succeeds.
- Competitive-profile access may remain available with a warning while first-time persistence is unresolved.
- Existing but unreadable rating records must surface temporary unavailability and must not be silently re-baselined.
- Existing ratings are never overwritten by the ensure flow.

## Access and Security Semantics

- Account-scoped authorization is mandatory; callers may retrieve or initialize only their own competitive rating.
- `guest_user` may receive only the account-required outcome and no durable rating data.
- `admin` gains no new player-scoped rating mutation or viewing capability through this feature.
- No public, spectator, opponent, or admin-facing read surface for another player's competitive rating is introduced by this feature.
- No new secret distribution paths are introduced; existing `.env` / secret-store handling remains unchanged.

## FR Traceability Annotations

- **FR-001 / FR-002 / FR-003 / FR-005 / FR-006 / FR-012**: The ensure operation checks for an existing rating, creates one baseline when missing, persists only one record, and reuses existing values without reset.
- **FR-004 / FR-007**: The retrieval contract returns one consistent ELO value across all three approved display contexts.
- **FR-008 / FR-009**: Guest callers receive an account-required restriction and no persistent ELO creation.
- **FR-010 / FR-010a / FR-011 / FR-011a**: Temporary-unavailable responses expose warning behavior, preserve competitive-profile warning access, suppress false confirmation of persistence, and block ranked queue or ranked match entry while unresolved.
- **FR-005a / FR-012a**: Existing invalid rating records surface temporary unavailability without baseline overwrite, and blocked ranked entry can be retried after persistence succeeds.
- **FR-013 / FR-014 / FR-015**: Contracts are limited to the player's own competitive contexts, do not include post-match ELO update behavior, and align with operational-incident requirements without exposing secrets.

## Error Semantics

- Invalid or expired authenticated session: authentication or access-denied response.
- Unknown or inaccessible account scope: access-denied response.
- Temporary persistence outage during first-time ensure: retryable temporary-unavailable response with context-specific access behavior.
- Existing rating record unreadable or missing required data: retryable temporary-unavailable response with `reason=existing_record_invalid` and no baseline overwrite.
- Existing rating retrieval requested before initialization: `409 Conflict` with `nextAction=call_ensure`.
