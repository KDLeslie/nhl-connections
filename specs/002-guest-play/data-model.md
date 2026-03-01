# Data Model: Guest Play Session (UC-02)

## Entity: GuestSession

- **Description**: Temporary player session for unauthenticated gameplay access.
- **Fields**:
  - `guestSessionId` (string, unique)
  - `role` (enum: `guest_user`)
  - `status` (enum: `initializing`, `active`, `retry_pending`, `terminated`)
  - `createdAt` (timestamp)
  - `lastActivityAt` (timestamp)
  - `retryAttemptCount` (integer; max 1 while in retry window)
  - `retryWindowOpenedAt` (timestamp, nullable)
  - `retryWindowExpiresAt` (timestamp, nullable; exactly 3 minutes after opening)
  - `terminationReason` (enum: `player_exit`, `retry_window_expired`, `retry_failed`, `creation_failed`, nullable)
- **Validation Rules**:
  - Role remains `guest_user` for entire guest flow.
  - No inactivity timeout applies while status is `active`.
  - After game-start failure, status transitions to `retry_pending` and opens one retry window.
  - Retry window allows one retry attempt within 3 minutes.
  - Session is non-reusable after termination.

## Entity: GameSession

- **Description**: Gameplay context associated with a player session.
- **Fields**:
  - `gameSessionId` (string, unique)
  - `guestSessionId` (foreign key to `GuestSession`)
  - `mode` (enum; includes ranked and non-ranked modes)
  - `status` (enum: `starting`, `active`, `failed_to_start`, `ended`)
  - `startedAt` (timestamp, nullable)
  - `endedAt` (timestamp, nullable)
  - `startFailureReason` (string, nullable)
- **Validation Rules**:
  - Can start only from valid `GuestSession.status = active`.
  - Failed starts must never leave `status = active`.
  - Partial startup state must be cleaned after `failed_to_start`.

## Entity: GuestPlayerState

- **Description**: In-session, non-durable state for active guest play.
- **Fields**:
  - `guestSessionId` (foreign key)
  - `displayAlias` (string, temporary)
  - `currentMatchStateRef` (string, nullable)
  - `modeAccess` (set; includes ranked and non-ranked)
  - `updatedAt` (timestamp)
- **Validation Rules**:
  - Exists only while `GuestSession.status` is `active` or `retry_pending`.
  - Deleted immediately on guest-session termination.

## Entity: GuestSessionThrottlePolicyState

- **Description**: Tracks repeated guest-session creation failures and cooldown enforcement.
- **Fields**:
  - `identityKey` (string, non-secret correlation key)
  - `failureWindowStartAt` (timestamp)
  - `failedAttemptsInWindow` (integer)
  - `cooldownUntil` (timestamp, nullable)
  - `lastThrottleEventAt` (timestamp, nullable)
- **Validation Rules**:
  - Threshold: 3 failed creation attempts within 5 minutes.
  - Action: block new creation attempts for 2 minutes.
  - Throttled outcomes expose remaining wait time in seconds.

## Entity: GuestSessionOperationalEvent

- **Description**: Non-sensitive observability and security event for guest lifecycle operations.
- **Fields**:
  - `eventId` (string, unique)
  - `eventType` (enum: `create_failed`, `cooldown_triggered`, `retry_window_expired`, `terminated_reuse_attempt`)
  - `guestSessionId` (string, nullable)
  - `identityKey` (string, nullable)
  - `occurredAt` (timestamp)
  - `metadata` (object; no secrets/plaintext credentials)
- **Validation Rules**:
  - MUST exclude plaintext credentials and secret material.

## Relationships

- `GuestSession` -> `GameSession`: one-to-many over retries; at most one active game session at a time.
- `GuestSession` -> `GuestPlayerState`: one-to-one while guest session is active/retry_pending.
- `GuestSessionThrottlePolicyState` -> guest-session creation attempts: zero-to-many attempts under failure/cooldown policy.
- `GuestSessionOperationalEvent` -> (`GuestSession`, `identityKey`): many-to-one audit stream.

## State Transitions

### GuestSession
- `initializing` -> `active` (creation success)
- `initializing` -> `terminated` (`creation_failed`)
- `active` -> `retry_pending` (game-start failure)
- `retry_pending` -> `active` (retry succeeds)
- `retry_pending` -> `terminated` (`retry_failed` or `retry_window_expired`)
- `active` -> `terminated` (`player_exit`)

### GameSession
- `starting` -> `active` (start succeeds)
- `starting` -> `failed_to_start` (start fails)
- `active` -> `ended` (player exit)

## Data Lifecycle Rules

- Guest artifacts are temporary and deleted at guest-session termination.
- No durable guest profile/account record is created.
- Reuse of terminated guest-session identifiers/tokens is rejected.
