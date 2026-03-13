# Data Model: Maintain a Friends List

**Feature**: Maintain a Friends List

## Entities

### FriendRequest

- **Purpose**: Track pending friend invitations and their lifecycle.
- **Fields**:
  - `requestId` (string, unique)
  - `requesterUserId` (string)
  - `recipientUserId` (string)
  - `status` (enum: `pending`, `accepted`, `declined`, `expired`)
  - `createdAt` (timestamp)
  - `expiresAt` (timestamp, +7 days)
  - `updatedAt` (timestamp)

- **Validation Rules**:
  - Unique `(requesterUserId, recipientUserId)` for `pending` requests.
  - Reject if requester == recipient.
  - Reject if users already friends.

- **State Transitions**:
  - `pending` -> `accepted` | `declined` | `expired`

### Friendship

- **Purpose**: Represent a mutual friend relationship.
- **Fields**:
  - `friendshipId` (string, unique)
  - `userIdA` (string)
  - `userIdB` (string)
  - `createdAt` (timestamp)

- **Validation Rules**:
  - Unique pair (`userIdA`, `userIdB`) irrespective of order.
  - Count of friendships per user cannot exceed 500.

### FriendPresence

- **Purpose**: Store online/offline presence with optional activity.
- **Fields**:
  - `userId` (string, unique)
  - `isOnline` (boolean)
  - `activity` (string, optional)
  - `lastSeenAt` (timestamp)

## Relationships

- `FriendRequest.requesterUserId` and `recipientUserId` -> identity/social profiles (SQLite)
- `Friendship.userIdA/userIdB` -> identity/social profiles (SQLite)

## Ownership & Storage

- **SQLite**: friend requests, friendships, presence snapshot metadata.
- **Neo4j**: unchanged; no new writes.
- **Runtime**: presence can be cached in session domain for realtime updates.
