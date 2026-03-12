# Realtime Events: Spectate Invites

## Channel

`match:{matchId}`

## Events

### spectate_invite.sent

**When**: Invite is created and delivery attempted.

**Payload**:
- `inviteId`
- `matchId`
- `senderUserId`
- `friendUserId`
- `deliveryStatus` (delivered|queued|failed)
- `expiresAt`

### spectate_invite.accepted

**When**: Invite is accepted and spectator connection is established.

**Payload**:
- `inviteId`
- `matchId`
- `spectatorUserId`
- `connected` (true)

### spectate_invite.join_failed

**When**: Invite acceptance fails due to capacity, match end, or realtime connection failure.

**Payload**:
- `inviteId`
- `matchId`
- `spectatorUserId`
- `errorCode` (CAPACITY_REACHED|MATCH_ENDED|REALTIME_CONNECT_FAILED|INVITE_EXPIRED)

### spectate_invite.expired

**When**: Invite expires before acceptance.

**Payload**:
- `inviteId`
- `matchId`
- `friendUserId`
- `expiresAt`

### spectate_invite.rejected

**When**: Invite cannot be created due to duplicate or already spectating.

**Payload**:
- `matchId`
- `friendUserId`
- `errorCode` (ALREADY_INVITED|ALREADY_SPECTATING)
