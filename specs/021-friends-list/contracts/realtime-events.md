# Realtime Events: Friends & Presence

## Channel

`user:{userId}`

## Events

### friends.request.sent

**When**: Friend request created.

**Payload**:
- `requestId`
- `requesterUserId`
- `recipientUserId`
- `status` (pending)
- `expiresAt`

### friends.request.accepted

**When**: Friend request accepted; friendship created.

**Payload**:
- `requestId`
- `userIdA`
- `userIdB`
- `createdAt`

### friends.request.declined

**When**: Friend request declined.

**Payload**:
- `requestId`
- `requesterUserId`
- `recipientUserId`
- `declinedAt`

### friends.request.expired

**When**: Friend request expired.

**Payload**:
- `requestId`
- `requesterUserId`
- `recipientUserId`
- `expiresAt`

### friends.list.updated

**When**: Friends list changes due to accept/remove.

**Payload**:
- `userId`
- `friendIds`
- `updatedAt`

### friends.presence.updated

**When**: Presence or activity indicator changes.

**Payload**:
- `userId`
- `isOnline`
- `activity`
- `lastSeenAt`
