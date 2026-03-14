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

**Example**

```json
{
  "playerType": "registered_user",
  "eloRating": 1460,
  "wins": 9,
  "losses": 4,
  "recentGames": [
    {
      "gameId": "game-123",
      "playedAt": "2026-03-14T12:00:00.000Z",
      "outcome": "win",
      "opponentLabel": "Recent Opponent"
    }
  ],
  "snapshotCapturedAt": "2026-03-14T12:05:00.000Z",
  "autoRefreshEnabled": false
}
```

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

**Example**

```json
{
  "playerType": "guest_user",
  "eloRating": 1000,
  "wins": 0,
  "losses": 0,
  "recentGames": [],
  "snapshotCapturedAt": "2026-03-14T12:05:00.000Z",
  "autoRefreshEnabled": false
}
```

#### Partial Data Response

- **Status**: `206 Partial Content`
- **Body**:
  - `playerType` (`registered_user`)
  - `availableData` (object with available fields)
  - `missingFields` (array of field names)
  - `message` (string indicating unavailable profile portions)
  - `snapshotCapturedAt` (timestamp)

**Example**

```json
{
  "playerType": "registered_user",
  "availableData": {
    "eloRating": 1400,
    "wins": 6,
    "losses": 2
  },
  "missingFields": [
    "recentGames"
  ],
  "message": "Some profile details are currently unavailable.",
  "snapshotCapturedAt": "2026-03-14T12:10:00.000Z"
}
```

#### Invalid or Expired Session

- **Status**: `401 Unauthorized`
- **Body**:
  - `errorCode` = `PROFILE_ACCESS_DENIED_SESSION_INVALID`
  - `message` (string)
  - `recoveryAction` (`relogin` or `start_new_guest_session`)

**Example**

```json
{
  "errorCode": "PROFILE_ACCESS_DENIED_SESSION_INVALID",
  "message": "Your registered session is invalid or expired. Please log in again to view your profile.",
  "recoveryAction": "relogin"
}
```

#### Profile Retrieval Failure

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `PROFILE_UNAVAILABLE`
  - `message` (string)
  - `retryable` = `true`
  - `retryHint` = `refresh_or_revisit_profile`

**Example**

```json
{
  "errorCode": "PROFILE_UNAVAILABLE",
  "message": "Profile data is temporarily unavailable.",
  "retryable": true,
  "retryHint": "refresh_or_revisit_profile"
}
```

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

**Example**

```json
{
  "accountId": "account-1",
  "games": [
    {
      "gameId": "game-123",
      "playedAt": "2026-03-14T12:00:00.000Z",
      "outcome": "win",
      "opponentLabel": "Recent Opponent"
    }
  ],
  "retrievedAt": "2026-03-14T12:30:00.000Z"
}
```

#### Guest Access Rejected

- **Status**: `403 Forbidden`
- **Body**:
  - `errorCode` = `PROFILE_HISTORY_REGISTERED_ONLY`
  - `message` (string)

**Example**

```json
{
  "errorCode": "PROFILE_HISTORY_REGISTERED_ONLY",
  "message": "Only registered players can view full profile history."
}
```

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
