# WebSocket Contract: Lobby Chat

## Channel

- Purpose: real-time lobby chat delivery, late-join history bootstrap, locked-state broadcast, and structured send failure handling.
- Authentication: the socket connection MUST be established as an authenticated lobby participant using the same session identity model as the HTTP contract.
- Authorization: `allowed` participants may send and read history, `muted` participants may read history only, and `banned` participants may neither send nor receive history.

## Shared Error Shape

All error events use this structured payload:

- `errorCode` (string)
- `category` (`authentication`, `authorization`, `validation`, `moderation`, `rate_limit`, `dependency`, `availability`)
- `message` (string)
- `retryable` (boolean)
- `retryAfterSeconds` (integer, optional)
- `cooldownEndsAt` (ISO timestamp, optional)
- `details` (object, optional)

## Events (Server -> Client)

**lobby.chat.message**
- Description: A chat message accepted and broadcast by the server.
- Payload:
  - `lobbyId` (string)
  - `message` (`LobbyMessage`)

**lobby.chat.history**
- Description: Recent chat history delivered to an eligible late joiner.
- Payload:
  - `lobbyId` (string)
  - `historyLimit` (integer, always `50`)
  - `messages` (ordered list of `LobbyMessage`)

**lobby.chat.locked**
- Description: Lobby chat locked at match start.
- Payload:
  - `lobbyId` (string)
  - `message` (string, exact value `Lobby chat is locked for this match.`)
  - `chatState` (string, value `locked`)

**lobby.chat.error**
- Description: Send or history request failed with a structured error.
- Payload:
  - `lobbyId` (string)
  - `requestType` (`send` or `history`)
  - `error` (`ChatErrorResponse`)

**lobby.chat.duplicate_suppressed**
- Description: A repeated send attempt reused an existing `clientMessageId` and did not create a second delivery.
- Payload:
  - `lobbyId` (string)
  - `clientMessageId` (string)
  - `existingMessageId` (string, optional)

## Events (Client -> Server)

**lobby.chat.send**
- Description: Send a lobby chat message. `clientMessageId` is required for idempotent dedupe across retries and reconnect.
- Payload:
  - `lobbyId` (string)
  - `clientMessageId` (string)
  - `content` (string, max 500 characters)

**lobby.chat.request_history**
- Description: Request recent chat history on lobby join.
- Payload:
  - `lobbyId` (string)

## Behavioral Guarantees

- Message ordering is server-authoritative. Clients MUST render by `deliverySequence`, not by local receipt time.
- At most one delivered `LobbyMessage` may result from a single `clientMessageId`.
- When moderation is enabled and unavailable, `lobby.chat.send` MUST fail closed with `errorCode = CHAT_MODERATION_UNAVAILABLE`.
- Rate limiting is enforced per participant; one participant receiving `CHAT_RATE_LIMITED` cannot prevent other eligible participants from sending.
- When the lobby enters the locked state, new send attempts MUST fail with `CHAT_LOCKED`, while previously delivered messages remain visible.

## Data Types

**LobbyMessage**
- `messageId` (string)
- `clientMessageId` (string)
- `lobbyId` (string)
- `senderId` (string)
- `senderDisplayName` (string)
- `content` (string)
- `createdAt` (ISO timestamp)
- `deliverySequence` (integer)

**ChatErrorResponse**
- `errorCode` (string)
- `category` (string)
- `message` (string)
- `retryable` (boolean)
- `retryAfterSeconds` (integer, optional)
- `cooldownEndsAt` (ISO timestamp, optional)
- `details` (object, optional)
