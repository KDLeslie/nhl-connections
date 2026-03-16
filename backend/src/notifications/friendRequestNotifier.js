/* Purpose: Record privacy-safe friend-request notifications for the UC-21 request lifecycle. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the in-process friend-request notification adapter.
 */
export function createFriendRequestNotifier() {
  const notificationsByUserId = new Map();

  function appendNotification(userId, notification) {
    const existingNotifications = notificationsByUserId.get(userId) ?? [];
    existingNotifications.push(cloneValue(notification));
    notificationsByUserId.set(userId, existingNotifications);
  }

  return {
    clear() {
      notificationsByUserId.clear();
    },
    listNotifications(userId) {
      return (notificationsByUserId.get(userId) ?? []).map(cloneValue);
    },
    notifyRequestDeclined({
      declinedAt,
      recipientUserId,
      recipientUsername,
      requestId,
      requesterUserId
    }) {
      appendNotification(requesterUserId, {
        declinedAt,
        recipientUserId,
        recipientUsername,
        requestId,
        type: 'friend_request.declined'
      });
    },
    notifyRequestReceived({
      expiresAt,
      recipientUserId,
      requestId,
      requesterUserId,
      requesterUsername
    }) {
      appendNotification(recipientUserId, {
        expiresAt,
        requestId,
        requesterUserId,
        requesterUsername,
        type: 'friend_request.received'
      });
    }
  };
}

