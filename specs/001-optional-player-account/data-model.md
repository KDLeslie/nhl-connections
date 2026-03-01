# Data Model: Create Optional Player Account

## Entity: PlayerRegistrationSubmission

- **Description**: Incoming registration payload from a guest player.
- **Fields**:
  - `submissionId` (string, request correlation identifier)
  - `username` (string, required)
  - `email` (string, required)
  - `emailCanonical` (string, derived lowercase email for case-insensitive comparisons)
  - `password` (string, required input)
  - `idempotencyFingerprint` (string, derived from username + emailCanonical + password input)
  - `submittedAt` (timestamp)
  - `sourceRole` (enum: `guest_user`)
  - `attemptWindowStart` (timestamp)
  - `failedAttemptsInWindow` (integer)
  - `cooldownUntil` (timestamp, nullable)
- **Validation Rules**:
  - `username` is required and unique in account namespace.
  - `email` is required, valid format, and unique case-insensitively via `emailCanonical`.
  - `password` must be at least 8 characters and include letters and at least one number.
  - Throttle trigger: if `failedAttemptsInWindow >= 5` in any rolling 10-minute window for same identity signals, set `cooldownUntil = now + 15 minutes`.
  - Throttled responses must expose `retryAfterSeconds = max(0, cooldownUntil - now)`.
  - Idempotent match window is 10 minutes and uses exact fingerprint criteria.

## Entity: PlayerAccount

- **Description**: Persistent registered player identity and account state.
- **Fields**:
  - `accountId` (string, unique)
  - `username` (string, unique)
  - `emailCanonical` (string, unique)
  - `passwordHash` (string, stored hashed credential)
  - `role` (enum: `registered_user`)
  - `status` (enum: `active`)
  - `createdAt` (timestamp)
  - `creationSource` (enum: `self_registration`)
- **Validation Rules**:
  - Account record is created exactly once per successful registration.
  - Concurrent duplicate submissions with same username/email identity pair must not create more than one account.
  - Account MUST NOT exist in partial/usable form if creation flow fails.

## Entity: PlayerCompetitiveProfile

- **Description**: Competitive tracking profile associated with registered account.
- **Fields**:
  - `profileId` (string, unique)
  - `accountId` (foreign key to `PlayerAccount`)
  - `eloRating` (number, initialized by platform default)
  - `matchHistoryEnabled` (boolean, true on creation)
  - `initializedAt` (timestamp)
- **Validation Rules**:
  - Profile is created/initialized in same successful flow as account creation.
  - Profile initialization is unavailable if account creation fails.

## Entity: RegistrationSecurityEvent

- **Description**: Auditable security/observability event for registration flow.
- **Fields**:
  - `eventId` (string, unique)
  - `eventType` (enum: `validation_failed`, `throttled`, `idempotent_suppressed`, `creation_failed`)
  - `identityKey` (string, non-secret correlation identifier)
  - `occurredAt` (timestamp)
  - `metadata` (object, excludes plaintext credential values)
- **Validation Rules**:
  - Events must never include plaintext password or equivalent credential secrets.

## Relationships

- `PlayerRegistrationSubmission` -> `PlayerAccount`: zero-or-one outcome per idempotency fingerprint window.
- `PlayerAccount` -> `PlayerCompetitiveProfile`: one-to-one at successful registration.
- `PlayerRegistrationSubmission` -> `RegistrationSecurityEvent`: one-to-many security/observability record stream.

## State Transitions

### Registration Submission State
- `received` -> `validated` -> `created` -> `confirmed`
- `received` -> `validation_failed` -> `corrected` -> `validated`
- `received|validation_failed` -> `throttled` (cooldown set, retryAfterSeconds returned) -> `received`
- `validated` -> `creation_failed` -> `retry_pending` -> `validated`
- `received` -> `duplicate_suppressed` (idempotent replay within 10-minute window) -> `confirmed_existing_outcome`

### Account State
- `none` -> `active` (on successful creation; role becomes `registered_user`)
- `none` (remains unchanged on validation failure, throttling, duplicate suppression, or system failure)

### Metric Accounting Rule
- Security-blocked submissions (`validation_failed`, `throttled`, `duplicate_suppressed`) are excluded from completion-time KPI denominator per FR-018.
