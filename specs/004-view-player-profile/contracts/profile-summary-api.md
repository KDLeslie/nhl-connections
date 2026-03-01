# Contract: Player Profile Summary Interface (UC-04)

## Purpose

Define externally visible profile-view contract behavior for registered and guest players, including snapshot rendering rules, refresh semantics, invalid-session denial behavior, and partial/unavailable profile outcomes.

## Operations

### 1) Get Profile Summary Snapshot

- **Method**: `GET`
- **Path**: `/api/profile/summary`
- **Caller Role**: `registered_user` or `guest_user` with valid session context

#### Success Response: Registered Player

- **Status**: `200 OK`
- **Body**:
  - `playerType` = `registered_user`
  - `eloRating` (number)
  - `wins` (integer)
  - `losses` (integer)
  - `recentGames` (array, max length 5)
  - `snapshotCapturedAt` (timestamp)
  - `autoRefreshEnabled` = `false`

#### Success Response: Guest Player

- **Status**: `200 OK`
- **Body**:
  - `playerType` = `guest_user`
  - `eloRating` (number; default matchmaking ELO)
  - `wins` = `0`
  - `losses` = `0`
  - `recentGames` = `[]`
  - `snapshotCapturedAt` (timestamp)
  - `autoRefreshEnabled` = `false`

#### Partial Data Response

- **Status**: `206 Partial Content`
- **Body**:
  - `playerType` (`registered_user`)
  - `availableData` (object with available fields)
  - `missingFields` (array of field names)
  - `message` (string indicating unavailable profile portions)
  - `snapshotCapturedAt` (timestamp)

#### Invalid or Expired Session

- **Status**: `401 Unauthorized`
- **Body**:
  - `errorCode` = `PROFILE_ACCESS_DENIED_SESSION_INVALID`
  - `message` (string)
  - `recoveryAction` (`relogin` or `start_new_guest_session`)

#### Profile Retrieval Failure

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `PROFILE_UNAVAILABLE`
  - `message` (string)
  - `retryable` = `true`
  - `retryHint` = `refresh_or_revisit_profile`

### 2) Get Full Profile Game History

- **Method**: `GET`
- **Path**: `/api/profile/history`
- **Caller Role**: `registered_user`

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `accountId` (string)
  - `games` (array of all historical game records)
  - `retrievedAt` (timestamp)

#### Guest Access Rejected

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `PROFILE_HISTORY_REGISTERED_ONLY`
  - `message` (string)

## Quantified Policy Rules

- Summary snapshot for registered users includes at most 5 recent games.
- Guest summary always returns default ELO with 0-0 record and no recent games.
- Snapshot responses are static while the page remains open (`autoRefreshEnabled=false`).
- Updated values appear only after explicit refresh/revisit that triggers a new summary request.
- Invalid/expired sessions never receive profile summary payloads.
- If session expiry occurs while a summary is already displayed, the current on-screen snapshot remains unchanged until an explicit refresh/revisit request is made.

## Behavioral Guarantees

- Profile summary never includes historical trend series or chart-oriented progression data.
- Profile summary provides no filtering/sorting controls or filter/sort parameters.
- Partial data responses must include both available values and explicit missing-field indicators.
- Service unavailability responses must provide a retry path.
- Full history retrieval is separated from summary retrieval and belongs to main full profile behavior.
- A refresh/revisit request made after session expiry must return invalid-session denial with recovery action.
