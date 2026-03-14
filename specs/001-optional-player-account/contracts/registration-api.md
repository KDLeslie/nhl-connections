# Contract: Registration Interface (UC-01)

## Purpose

Define the externally visible contract for creating an optional player account and enabling ELO/match-history tracking.

## Endpoint Contract

- **Operation**: Create optional player account
- **Method**: `POST`
- **Path**: `/api/players/register`
- **Caller Role**: `guest_user`

## Request Schema

- `username` (string, required)
- `email` (string, required)
- `password` (string, required)
- `idempotencyKey` (string, optional)

## Validation and Security Rules

- Password policy: minimum 8 characters including letters and at least one number.
- Email uniqueness is case-insensitive.
- Throttle trigger (FR-011): 5 failed registration attempts within rolling 10 minutes for the same account identity signals.
- Cooldown action (FR-011): 15-minute cooldown after trigger.
- Retry timing (FR-021): all throttled responses include `retryAfterSeconds`.
- Idempotency definition (FR-015): identical submission means same username + same case-insensitive email + same password input within 10 minutes.
- Concurrent guarantee (FR-017): concurrent duplicate submissions with same username/email identity pair across sessions/devices produce at most one account creation.
- Security precedence (FR-018): security controls (validation, throttling, duplicate suppression) take priority over speed metric accounting; blocked submissions are excluded from completion-time KPI.

## Success Response

- **Status**: `201 Created`
- **Body**:
  - `accountId` (string)
  - `idempotentReplay` (`false`)
  - `role` (`registered_user`)
  - `status` (`active`)
  - `eloTrackingEnabled` (`true`)
  - `matchHistoryEnabled` (`true`)
  - `message` (string confirmation)

## Idempotent Replay Response

- **Status**: `200 OK` (or equivalent idempotent success class)
- **Body**:
  - `accountId` (string)
  - `idempotentReplay` (`true`)
  - `role` (`registered_user`)
  - `message` (string indicating existing outcome returned)

## Validation Failure Response

- **Status**: `400 Bad Request` (format/completeness), `409 Conflict` (duplicate username/email)
- **Body**:
  - `errorCode` (string; `validation_failed`, `missing_required_field`, `invalid_format`, `password_policy_violation`, `duplicate_username`, or `duplicate_email`)
  - `message` (string)
  - `fieldErrors` (array of `{ field, reason, message }` when applicable)

## Throttling Response

- **Status**: `429 Too Many Requests`
- **Body**:
  - `errorCode` = `throttled`
  - `message` (string)
  - `retryAfterSeconds` (number, required)
  - `retryAfterHuman` (string, required)

## System Failure Response

- **Status**: `503 Service Unavailable` (or equivalent server error class)
- **Body**:
  - `errorCode` = `ACCOUNT_CREATION_FAILED`
  - `message` (string)
  - `retryable` (`true`)

## Behavioral Guarantees

- Account is active immediately on successful creation (no verification gate).
- On failure during creation, no usable partial account is persisted and caller remains `guest_user`.
- Registration side effects do not modify multiplayer turn/timer/game state.
- Security and observability events for validation failures, throttling, idempotent suppression, creation failures, and creation recovery are recorded without plaintext credential values.
