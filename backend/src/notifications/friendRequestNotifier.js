/* Purpose: Record privacy-safe friend-request notifications for the UC-21 request lifecycle. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the in-process friend-request notification adapter.
 * @param {{ notificationPublisher?: any }} [options]
 */
export function createFriendRequestNotifier(options = {}) {
  const { notificationPublisher } = options;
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
      
      notificationPublisher?.publish({
        userId: requesterUserId,
        eventType: 'notification.friend_request.declined',
        payload: {
          recipientUserId,
          recipientUsername,
          requestId
        }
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
      
      notificationPublisher?.publish({
        userId: recipientUserId,
        eventType: 'notification.friend_request.received',
        payload: {
          requestId,
          requesterUserId,
          requesterUsername,
          expiresAt
        }
      });
    }
  };
}


