# Data Model: Communicate with Players in Lobby

## Entities

**Lobby Message**
- Fields: `messageId`, `clientMessageId`, `lobbyId`, `senderId`, `senderDisplayName`, `content`, `createdAt`, `deliverySequence`
- Validation:
  - `messageId` is unique per delivered message.
  - `clientMessageId` is unique per sender within the active lobby session.
  - `content` is required, capped at 500 characters, and cannot contain unsupported control characters.
  - `deliverySequence` is assigned by the server and strictly increases within a lobby.

**Lobby Chat Stream**
- Fields: `lobbyId`, `status` (`active`, `locked`, `ended`), `messages`, `lastSequence`, `lastUpdatedAt`
- Validation:
  - Messages are rendered and replayed in ascending `deliverySequence`.
  - History exposure is capped to the 50 most recent active-session messages.
  - When `status = locked`, no new messages may be accepted.
  - When `status = ended`, retained history is cleared.

**Chat Policy**
- Fields: `lobbyId`, `chatEnabled`, `moderationEnabled`, `historyLimit`, `rateLimitWindowSeconds`, `rateLimitMaxMessages`, `cooldownSeconds`, `lockOnMatchStart`
- Validation:
  - `historyLimit` = 50 for UC-23.
  - `rateLimitWindowSeconds` = 10, `rateLimitMaxMessages` = 5, `cooldownSeconds` = 15.
  - When moderation is enabled and unavailable, sends fail closed.

**Chat Participation State**
- Fields: `lobbyId`, `playerId`, `role` (`guest_user`, `registered_user`, `admin`), `permission` (`allowed`, `muted`, `banned`), `canViewHistory`, `canSendMessages`, `updatedAt`
- Validation:
  - `allowed` participants may send and view history.
  - `muted` participants may view history but may not send.
  - `banned` participants may neither send nor view history.
  - Lobby chat access requires an authenticated lobby participant regardless of role.

**Message Submission Attempt**
- Fields: `attemptId`, `lobbyId`, `playerId`, `clientMessageId`, `contentHash`, `submittedAt`, `status` (`accepted`, `rejected_validation`, `rejected_moderation`, `rejected_permission`, `rejected_locked`, `rejected_rate_limited`, `rejected_unavailable`, `queued_for_reconnect`, `duplicate_suppressed`), `resultMessageId`
- Validation:
  - A single `clientMessageId` may lead to at most one delivered `resultMessageId`.
  - Retries and reconnect resends for the same `clientMessageId` must resolve to the original accepted result or duplicate suppression.
  - `contentHash` supports duplicate suppression diagnostics without relying on raw content reuse.

**Rate Limit Counter**
- Fields: `lobbyId`, `playerId`, `windowStartedAt`, `messageCount`, `cooldownEndsAt`
- Validation:
  - Counters are tracked per participant.
  - When `messageCount > 5` within 10 seconds, `cooldownEndsAt` is set to 15 seconds after the triggering attempt.
  - One participant's cooldown cannot affect another participant's eligibility.

**Queued Chat Retry**
- Fields: `queuedRetryId`, `lobbyId`, `playerId`, `clientMessageId`, `queuedAt`, `retryStatus` (`pending`, `sent`, `expired`, `failed`), `failureReason`
- Validation:
  - At most one queued retry exists per `clientMessageId`.
  - A queued retry is submitted automatically after reconnect once.
  - A failed queued retry cannot create a second delivered message.

**Chat Error Response**
- Fields: `errorCode`, `category`, `message`, `retryable`, `retryAfterSeconds`, `cooldownEndsAt`, `details`
- Validation:
  - Error payload shape is consistent across HTTP and WebSocket surfaces.
  - `retryAfterSeconds` is required for rate-limit errors and optional for temporary unavailability.
  - `details` carries structured machine-readable metadata such as `field`, `historyLimit`, or `permissionState`.

## Relationships

- `Lobby Chat Stream` contains ordered `Lobby Message` records.
- `Chat Policy` applies to one `Lobby Chat Stream` and all `Chat Participation State` rows for the lobby.
- `Chat Participation State` gates both `Message Submission Attempt` and history access.
- `Message Submission Attempt` may create one `Lobby Message` or one `Queued Chat Retry`, but never multiple delivered messages.
- `Rate Limit Counter` and `Queued Chat Retry` are both scoped to one participant within one lobby.

## State Transitions

- `Chat Participation State`: `allowed -> muted -> allowed`, `allowed -> banned`, `muted -> banned`.
- `Lobby Chat Stream`: `active -> locked -> ended`.
- `Message Submission Attempt`:
  - `accepted` on successful validation, moderation, permission, and lock checks.
  - `queued_for_reconnect` when connection loss occurs before authoritative acceptance.
  - `queued_for_reconnect -> sent` after one successful reconnect resend.
  - `queued_for_reconnect -> failed` when reconnect resend cannot be delivered.
  - `accepted` or `queued_for_reconnect -> duplicate_suppressed` if the same `clientMessageId` is replayed.
- `Queued Chat Retry`: `pending -> sent`, `pending -> failed`, `pending -> expired`.
