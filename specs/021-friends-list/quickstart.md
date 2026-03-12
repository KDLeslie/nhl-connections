# Quickstart: Maintain a Friends List

## Preconditions

- User is authenticated and is a `registered_user`.

## 1. View friends list

**Request**: `GET /friends`

**Expected**:
- Returns list of friends with username and online/offline status.

## 2. Search users

**Request**: `GET /friends/search?q=<username>`

**Expected**:
- Returns matching users or empty results.

## 3. Send friend request

**Request**: `POST /friends/requests`

**Body**:
```json
{
  "username": "target_user"
}
```

**Expected**:
- Request created with `pending` status.
- Recipient receives notification.

## 4. Accept friend request

**Request**: `POST /friends/requests/{requestId}/accept`

**Expected**:
- Friendship created.
- Both users’ lists updated within 5 seconds.

## 5. Decline or expire request

**Request**: `POST /friends/requests/{requestId}/decline`

**Expected**:
- Request marked declined; requester notified.

If request exceeds 7 days, it becomes `expired` and can be resent.

## 6. Remove friend

**Request**: `DELETE /friends/{friendUserId}`

**Expected**:
- Friendship removed from both lists.

## 7. Service unavailable

- If friends service is down, UI displays “Friends list unavailable” and no partial data.
