# Data Model: Secure Player Login (UC-03)

## Entity: RegisteredPlayerAccount

- **Description**: Durable identity and access record for a registered player.
- **Fields**:
  - `accountId` (string, unique)
  - `email` (string, unique)
  - `passwordHash` (string)
  - `role` (enum: `registered_user`)
  - `mfaEnabled` (boolean)
  - `mfaMethod` (enum: `one_time_code`, nullable when `mfaEnabled=false`)
  - `accountStatus` (enum: `active`, `locked`)
  - `lockoutUntil` (timestamp, nullable)
  - `createdAt` (timestamp)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - Plaintext password storage is forbidden.
  - `accountStatus=locked` requires non-null `lockoutUntil` in the future.
  - Only `registered_user` role is granted after successful authentication.

## Entity: AuthenticationAttempt

- **Description**: Per-account login attempt tracking for security policy enforcement.
- **Fields**:
  - `attemptId` (string, unique)
  - `accountId` (foreign key to `RegisteredPlayerAccount`)
  - `attemptedAt` (timestamp)
  - `result` (enum: `success`, `invalid_credentials`, `mfa_failed`, `locked`)
  - `consecutiveFailedCount` (integer)
  - `lockoutTriggered` (boolean)
- **Validation Rules**:
  - Lockout triggers when `consecutiveFailedCount` reaches 10.
  - Lockout duration is fixed to 15 minutes from trigger time.
  - Successful login resets `consecutiveFailedCount`.

## Entity: AuthenticatedSession

- **Description**: Active authenticated session state used for account access.
- **Fields**:
  - `sessionId` (string, unique)
  - `accountId` (foreign key)
  - `status` (enum: `active`, `revoked`, `terminated`)
  - `rememberMe` (boolean)
  - `createdAt` (timestamp)
  - `lastAuthenticatedAt` (timestamp)
  - `terminatedAt` (timestamp, nullable)
  - `terminationReason` (enum: `explicit_logout`, `session_replaced`, `security_revocation`, `profile_unavailable`, nullable)
- **Validation Rules**:
  - No inactivity timeout transition exists for `active` sessions.
  - On concurrent login, prior active session transitions to `terminated` with `terminationReason=session_replaced`.
  - Sessions must be revoked/terminated when profile retrieval fails or is partial.

## Entity: MfaChallenge

- **Description**: One-time code challenge required for MFA-enabled accounts.
- **Fields**:
  - `challengeId` (string, unique)
  - `accountId` (foreign key)
  - `codeHash` (string)
  - `issuedAt` (timestamp)
  - `expiresAt` (timestamp)
  - `attemptCount` (integer)
  - `status` (enum: `pending`, `verified`, `failed`, `expired`)
- **Validation Rules**:
  - Only one-time code method is valid in this feature.
  - While `status=pending` and `expiresAt` is in the future, repeated verify attempts are allowed until success or expiry.
  - Invalid or expired challenges must block session creation.

## Entity: ProfileLoadResult

- **Description**: Outcome of profile retrieval required before granting gameplay access.
- **Fields**:
  - `resultId` (string, unique)
  - `accountId` (foreign key)
  - `retrievedAt` (timestamp)
  - `status` (enum: `complete`, `partial`, `failed`)
  - `missingFields` (string array, nullable)
  - `requiredFieldGroups` (object, required):
    - `identity` (boolean)
    - `progress` (boolean)
    - `elo` (boolean)
- **Validation Rules**:
  - Only `status=complete` permits full account gameplay access.
  - `status=complete` requires `requiredFieldGroups.identity=true`, `requiredFieldGroups.progress=true`, and `requiredFieldGroups.elo=true`.
  - `partial` or `failed` requires active session termination and denied gameplay access.
  - Login remains retry-eligible after `partial` or `failed` once required field groups are restored and `status` evaluates to `complete`.

## Entity: AuthOperationalEvent

- **Description**: Non-sensitive operational/security event stream for login and session policy outcomes.
- **Fields**:
  - `eventId` (string, unique)
  - `eventType` (enum: `login_failed`, `lockout_triggered`, `mfa_failed`, `session_replaced`, `profile_load_failed`, `profile_load_partial`)
  - `accountId` (string, nullable)
  - `sessionId` (string, nullable)
  - `occurredAt` (timestamp)
  - `metadata` (object; secret-safe)
- **Validation Rules**:
  - No plaintext passwords, MFA codes, tokens, or secret values in `metadata`.

## Relationships

- `RegisteredPlayerAccount` -> `AuthenticationAttempt`: one-to-many.
- `RegisteredPlayerAccount` -> `AuthenticatedSession`: one-to-many over account lifetime; at most one `active` session at a time under concurrent replacement policy.
- `RegisteredPlayerAccount` -> `MfaChallenge`: one-to-many.
- `RegisteredPlayerAccount` -> `ProfileLoadResult`: one-to-many.
- `AuthOperationalEvent` associates with account/session context as available.

## State Transitions

### RegisteredPlayerAccount
- `active` -> `locked` (10 consecutive failed attempts)
- `locked` -> `active` (`lockoutUntil` elapsed and valid login)

### AuthenticatedSession
- `active` -> `terminated` (`explicit_logout`)
- `active` -> `terminated` (`session_replaced` on concurrent login)
- `active` -> `revoked` (`security_revocation`)
- `active` -> `terminated` (`profile_unavailable` when profile retrieval is failed/partial)

### MfaChallenge
- `pending` -> `verified` (valid one-time code)
- `pending` -> `failed` (invalid one-time code)
- `failed` -> `pending` (retry allowed while challenge remains valid)
- `pending` -> `expired` (expiry reached)

## Data Lifecycle Rules

- Account and profile data are durable in account storage scope.
- Session and challenge records follow security retention policy and are not exposed as plaintext secrets.
- Profile retrieval outcomes drive immediate login admission decision; failed/partial results do not permit gameplay access.
