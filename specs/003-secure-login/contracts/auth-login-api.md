# Contract: Secure Login and Session Policy Interface (UC-03)

## Purpose

Define externally visible backend contract behavior for secure login, MFA, lockout handling, concurrent session replacement, and profile completeness gating.

## Operations

### 1) Start Login (Primary Credentials)

- **Method**: `POST`
- **Path**: `/api/auth/login`
- **Caller Role**: Unauthenticated player

#### Request Body

- `email` (string)
- `password` (string)
- `rememberMe` (boolean, optional)

#### Success Response (No MFA Required)

- **Status**: `200 OK`
- **Body**:
  - `accountId` (string)
  - `role` (`registered_user`)
  - `sessionId` (string)
  - `sessionStatus` (`active`)
  - `previousSessionTerminated` (boolean; `true` when concurrent replacement occurred)

#### MFA Required Response

- **Status**: `202 Accepted`
- **Body**:
  - `mfaRequired` (`true`)
  - `mfaMethod` (`one_time_code`)
  - `mfaChallengeId` (string)

#### Invalid Credentials

- **Status**: `401 Unauthorized`
- **Body**:
  - `errorCode` = `INVALID_CREDENTIALS`
  - `message` (string)
  - `remainingAttemptsBeforeLockout` (number, optional)

#### Account Locked

- **Status**: `423 Locked`
- **Body**:
  - `errorCode` = `ACCOUNT_LOCKED`
  - `message` (string)
  - `lockoutRemainingSeconds` (number, required)

#### Profile Retrieval Failed or Partial

- **Status**: `503 Service Unavailable`
- **Body**:
  - `errorCode` = `PROFILE_UNAVAILABLE`
  - `message` (string)
  - `loginGranted` (`false`)
  - `retryable` (`true`)
  - `retryCondition` (`requires_full_profile_availability`)
  - `requiredFieldGroups` (object, required):
    - `identity` (boolean)
    - `progress` (boolean)
    - `elo` (boolean)
  - `missingRequiredGroups` (array of `identity|progress|elo`, optional)

### 2) Verify MFA One-Time Code

- **Method**: `POST`
- **Path**: `/api/auth/login/mfa/verify`
- **Caller Role**: Unauthenticated player with pending challenge

#### Request Body

- `mfaChallengeId` (string)
- `oneTimeCode` (string)
- `rememberMe` (boolean, optional)

#### Success Response

- **Status**: `200 OK`
- **Body**:
  - `accountId` (string)
  - `role` (`registered_user`)
  - `sessionId` (string)
  - `sessionStatus` (`active`)
  - `previousSessionTerminated` (boolean)

#### Invalid MFA Code

- **Status**: `401 Unauthorized`
- **Body**:
  - `errorCode` = `MFA_INVALID_CODE`
  - `message` (string)
  - `retryable` (`true` when challenge is still pending and unexpired)
  - `challengeStatus` (`pending` or `expired`)

#### Expired/Invalid Challenge

- **Status**: `410 Gone`
- **Body**:
  - `errorCode` = `MFA_CHALLENGE_EXPIRED`
  - `message` (string)

### 3) Logout (Explicit Session Termination)

- **Method**: `POST`
- **Path**: `/api/auth/logout`
- **Caller Role**: `registered_user`

#### Success Response

- **Status**: `204 No Content`

## Quantified Policy Rules

- Lockout policy: 10 consecutive failed credential attempts triggers 15-minute lockout.
- Concurrent-session policy: new successful login terminates previous active session.
- MFA policy: one-time-code verification only for MFA-enabled accounts.
- Profile completeness policy: failed or partial profile retrieval denies gameplay access and ends login flow.
- Inactivity policy: no inactivity timeout; active session persists until explicit logout or security revocation.

## Behavioral Guarantees

- Invalid credentials increment failed-attempt tracking and never create authenticated session.
- Locked accounts reject login attempts until lockout period ends.
- MFA-enabled accounts cannot complete login without valid one-time code.
- MFA verification may be retried with a valid one-time code while the issued challenge remains pending and unexpired.
- Concurrent login always leaves only one active session for the account.
- Superseded session is no longer valid for authenticated actions.
- Profile retrieval failure or partial retrieval prevents gameplay access.
- Login remains retryable after profile retrieval failure/partial denial once required profile field groups (`identity`, `progress`, `elo`) are restored and complete.
- Login/session observability events are recorded without plaintext credentials, MFA codes, tokens, or secrets.
