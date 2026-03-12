# Realtime Contract: Direct Messages

## Channel

- Purpose: deliver accepted direct messages to online recipients and keep open threads synchronized in server-authoritative order.
- Access: authenticated `registered_user` participants only.

## Server -> Client Events

**dm.message.received**
- Description: A newly accepted direct message for an online recipient or sender thread update.
- Payload:
  - `threadId` (string)
  - `message` (`DirectMessage`)

**dm.delivery.pending**
- Description: A message was accepted for an offline recipient and is pending later presentation.
- Payload:
  - `threadId` (string)
  - `messageId` (string)
  - `recipientId` (string)

**dm.thread.hidden**
- Description: The requesting player's local thread visibility has been updated.
- Payload:
  - `threadId` (string)
  - `hiddenLocally` (boolean)

## Client -> Server Events

**dm.thread.subscribe**
- Description: Subscribe to live updates for an existing eligible direct-message thread.
- Payload:
  - `threadId` (string)

## Data Types

**DirectMessage**
- `messageId` (string)
- `threadId` (string)
- `senderId` (string)
- `recipientId` (string)
- `clientMessageId` (string)
- `content` (string)
- `createdAt` (ISO timestamp)
- `deliveryState` (`delivered_online`, `pending_offline_delivery`, `presented_after_reconnect`)

## Behavioral Guarantees

- Clients render direct messages in server-authoritative chronological order.
- Replays that reuse the same `clientMessageId` within the HTTP contract's dedupe window do not produce a second `dm.message.received` event.
- Offline pending delivery does not create duplicate message entries when the recipient reconnects.
- Hidden-thread updates affect only the requesting player's local visibility state.
