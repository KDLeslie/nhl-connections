# Data Model: Message Friends and View Chat History

## Entities

**Direct Message Thread**
- Fields: `threadId`, `participantAId`, `participantBId`, `lastAcceptedMessageAt`, `threadStatus`
- Validation:
  - Exactly two distinct confirmed-friend participants are associated with a thread.
  - `threadStatus` remains active unless platform policy closes the thread.
  - A blocked non-friend attempt cannot create a new thread.

**Direct Message**
- Fields: `messageId`, `threadId`, `senderId`, `recipientId`, `clientMessageId`, `content`, `createdAt`, `deliveryState`, `moderationState`
- Validation:
  - `content` is required, capped at 500 characters, and cannot contain unsupported characters.
  - `clientMessageId` is required on each send attempt and must be unique per sender within the active dedupe window.
  - `deliveryState` is one of `delivered_online`, `pending_offline_delivery`, or `presented_after_reconnect`.
  - `moderationState` is `accepted` or `blocked`.
  - Only accepted messages become part of the thread history.

**Send Idempotency Record**
- Fields: `senderId`, `recipientId`, `clientMessageId`, `firstAcceptedMessageId`, `firstAcceptedAt`, `dedupeWindowEndsAt`, `requestHash`
- Validation:
  - A successful send stores one idempotency record keyed by `senderId + recipientId + clientMessageId`.
  - Replays with the same `clientMessageId` and matching `requestHash` inside the dedupe window do not create a second message.
  - Replays inside the dedupe window return the original `firstAcceptedMessageId` as the canonical duplicate reference.
  - The dedupe window is fixed at 10 minutes from `firstAcceptedAt` for deterministic contract and integration testing.

**Message Rate Limit State**
- Fields: `senderId`, `windowStartedAt`, `windowEndsAt`, `acceptedMessageCount`, `blockedUntil`
- Validation:
  - A sender may submit at most 20 accepted messages per rolling 60-second window across all DM threads.
  - When the limit is exceeded, the blocked send is rejected with retry timing derived from `windowEndsAt`.
  - Rate-limit rejection does not create a `Direct Message` record or a `Send Idempotency Record`.

**Thread Visibility State**
- Fields: `threadId`, `playerId`, `isHiddenLocally`, `hiddenAt`
- Validation:
  - `isHiddenLocally` affects only the requesting player's thread list and view state.
  - The other participant's visibility state is unchanged by a local deletion action.

**Messaging Permission State**
- Fields: `playerId`, `recipientId`, `friendshipState`, `role`, `canOpenThread`, `canSendMessage`
- Validation:
  - `friendshipState` must be `confirmed_friend` for persistent DM access.
  - `registered_user` may open and send in threads; `guest_user` may not use persistent DMs.
  - A blocked permission state prevents thread creation and message storage.

**Moderation Review Event**
- Fields: `eventId`, `threadId`, `senderId`, `recipientId`, `occurredAt`, `reasonCode`, `reviewStatus`, `contentFingerprint`, `redactedPreview`, `policyVersion`
- Validation:
  - A moderation-block event exists for blocked policy violations.
  - The blocked content is not stored as a normal direct-message history entry.
  - `contentFingerprint` and optional `redactedPreview` support audit review without preserving full blocked message content in conversation history.
  - Review access is limited to authorized moderation or admin actors.

## Relationships

- A `Direct Message Thread` contains ordered accepted `Direct Message` records.
- Each `Direct Message Thread` has up to two `Thread Visibility State` rows, one per participant.
- `Messaging Permission State` governs whether a thread may be opened or a message may be sent.
- `Send Idempotency Record` references one accepted `Direct Message` and suppresses duplicate replay attempts for the same sender/recipient pair.
- `Message Rate Limit State` governs temporary send rejection without changing thread history.
- `Moderation Review Event` references a blocked send attempt without creating a normal conversation entry.

## State Transitions

- `Direct Message.deliveryState`: `pending_offline_delivery -> presented_after_reconnect` or `delivered_online`.
- `Send Idempotency Record`: `absent -> active -> expired`, where `expired` means the original duplicate-suppression window has elapsed.
- `Message Rate Limit State`: `within_limit -> throttled -> within_limit` once the sender passes `windowEndsAt`.
- `Thread Visibility State.isHiddenLocally`: `false -> true`, with later re-entry to the thread restoring visibility if allowed by product policy.
- `Messaging Permission State`: `blocked` when users are not confirmed friends or the actor is a guest user; `allowed` only for registered confirmed friends.
