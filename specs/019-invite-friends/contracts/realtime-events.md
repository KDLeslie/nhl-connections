# Realtime Events: Lobby Invites

## Events

### lobby_invite.sent

- **When**: An invite is created and delivery is initiated.
- **Payload**:
  - `inviteId` (string)
  - `lobbyId` (string)
  - `friendId` (string)
  - `deliveryChannels` (array: `in_app`, `push`)

### lobby_invite.delivered

- **When**: An invite delivery attempt succeeds.
- **Payload**:
  - `inviteId` (string)
  - `friendId` (string)
  - `channel` (string)
  - `deliveredAt` (datetime)

### lobby_invite.failed

- **When**: An invite delivery attempt fails.
- **Payload**:
  - `inviteId` (string)
  - `friendId` (string)
  - `channel` (string)
  - `reason` (string)
  - `retryable` (boolean)

### lobby_invite.accepted

- **When**: A friend accepts an invite and join begins.
- **Payload**:
  - `inviteId` (string)
  - `lobbyId` (string)
  - `friendId` (string)
  - `reservationExpiresAt` (datetime)

### lobby_invite.join_failed

- **When**: Invite acceptance fails due to capacity, policy, or realtime connection failure.
- **Payload**:
  - `inviteId` (string)
  - `friendId` (string)
  - `reason` (string)
  - `retryable` (boolean)
