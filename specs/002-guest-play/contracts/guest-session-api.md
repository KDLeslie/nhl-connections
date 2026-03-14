# Contract: Guest Session and Guest Game Start Interface (UC-02)

## Purpose

Define externally visible backend contract behavior for starting guest play, handling quantified failure/retry/cooldown rules, and ending guest sessions.

## Operations

### 1) Start Guest Session and Enter Gameplay

- **Method**: `POST`
- **Path**: `/api/guest/sessions`
- **Caller Role**: Unauthenticated player (assigned `guest_user` on success)

#### Success Response

- **Status**: `201 Created`
- **Body**:
  - `guestSessionId` (string)
  - `role` (`guest_user`)
  - `gameSessionId` (string)
  - `gameStatus` (`active`)
  - `modeAccess` (includes ranked and non-ranked)

#### Initial Start Failure After Guest Session Creation

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `GAME_START_FAILED_INITIAL`
  - `message` (string)
  - `guestSessionId` (string, required)
  - `guestSessionStatus` (`retry_pending`)
  - `safeRetryState` (`true`)
  - `retryWindow` (object, required):
    - `allowedAttempts` = `1`
    - `remainingAttempts` (`1` on first failure)
    - `expiresInSeconds` (number, required; max 180)

**Example**:

```json
{
  "errorCode": "GAME_START_FAILED_INITIAL",
  "guestSessionId": "guest_123",
  "guestSessionStatus": "retry_pending",
  "message": "The game could not be started yet. You can retry from the guest entry point.",
  "retryWindow": {
    "allowedAttempts": 1,
    "remainingAttempts": 1,
    "expiresInSeconds": 180
  },
  "safeRetryState": true
}
```

#### Guest Session Creation Failure

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `GUEST_SESSION_UNAVAILABLE`
  - `message` (string)
  - `retryable` (`true`)

#### Throttling Failure

- **Status**: `429 Too Many Requests`
- **Body**:
  - `errorCode` = `GUEST_SESSION_THROTTLED`
  - `message` (string)
  - `retryAfterSeconds` (number, required)

**Example**:

```json
{
  "errorCode": "GUEST_SESSION_THROTTLED",
  "message": "Guest play is temporarily unavailable. Please retry when the cooldown ends.",
  "retryAfterSeconds": 120
}
```

### 2) Retry Game Start for Existing Guest Session

- **Method**: `POST`
- **Path**: `/api/guest/sessions/{guestSessionId}/retry-start`
- **Caller Role**: `guest_user`

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `guestSessionId` (string)
  - `gameSessionId` (string)
  - `gameStatus` (`active`)

#### Retry Window Expired / Session Terminated

- **Status**: `410 Gone`
- **Body**:
  - `errorCode` = `GUEST_SESSION_TERMINATED`
  - `message` (string)
  - `requiresNewGuestStart` (`true`)

#### Start Failure During Retry

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `GAME_START_FAILED`
  - `message` (string)
  - `retryable` (`false` when retry window exhausted or retry attempt consumed)

**Example**:

```json
{
  "errorCode": "GAME_START_FAILED",
  "message": "The guest game session could not be started again.",
  "retryable": false
}
```

### 3) End Guest Session

- **Method**: `DELETE`
- **Path**: `/api/guest/sessions/{guestSessionId}`
- **Caller Role**: `guest_user`

#### Success Response

- **Status**: `204 No Content`

## Quantified Policy Rules

- Cooldown trigger: 3 failed guest-session creation attempts within 5 minutes.
- Cooldown duration: 2 minutes (all new starts blocked during interval).
- Retry window after initial game-start failure: one retry attempt within 3 minutes.

## Behavioral Guarantees

- Guest gameplay can enter any gameplay mode, including ranked competitive modes.
- Guest session remains active until explicit exit unless terminated by retry-window failure/expiry.
- Guest session creation failures never place player into gameplay.
- Initial-start failures after guest creation place player into safe retry state and keep the guest session valid during retry window.
- Safe retry state is non-playable guest entry/main-menu state with retry action available.
- Partial initial game-start state is cleaned when initial start fails.
- Guest session termination deletes guest player state and temporary guest credentials.
- Terminated guest session IDs/tokens are invalid for subsequent gameplay access.
- Guest flow must not escalate role to `registered_user` or `admin`.
- Observability events for create failure, cooldown trigger, retry-window expiry, and terminated-session reuse attempts are recorded without secret/plaintext credential data.
- Retry failure responses explicitly return `retryable: false`, and cooldown responses explicitly return `retryAfterSeconds`.
