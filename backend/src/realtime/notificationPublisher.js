/* Purpose: Broadcast app-level notifications (friend requests, invites, direct messages) to subscribed users in real-time. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Notification event types that can be published.
 * @readonly
 */
export const NOTIFICATION_EVENT_TYPES = {
  FRIEND_REQUEST_RECEIVED: 'notification.friend_request.received',
  FRIEND_REQUEST_DECLINED: 'notification.friend_request.declined',
  FRIEND_REQUEST_ACCEPTED: 'notification.friend_request.accepted',
  LOBBY_INVITE_RECEIVED: 'notification.lobby_invite.received',
  SPECTATE_INVITE_RECEIVED: 'notification.spectate_invite.received',
  DIRECT_MESSAGE_RECEIVED: 'notification.direct_message.received'
};

/**
 * Create the in-memory app notification publisher.
 */
export function createNotificationPublisher() {
  // Map of userId -> Set of listener functions
  const listenersByUserId = new Map();
  
  // Map of userId -> Array of events
  const eventsByUserId = new Map();

  return {
    /**
     * Publish a notification event to a single user.
     * @param {{ userId: string, eventType: string, payload: any }} options
     */
    publish({ userId, eventType, payload }) {
      const event = cloneValue({
        eventType,
        payload,
        publishedAt: new Date().toISOString()
      });

      // Store event for potential replay/recovery
      const userEvents = eventsByUserId.get(userId) ?? [];
      userEvents.push(event);
      // Keep last 100 events per user
      if (userEvents.length > 100) {
        userEvents.shift();
      }
      eventsByUserId.set(userId, userEvents);

      // Notify all listeners for this user
      const listeners = listenersByUserId.get(userId) ?? new Set();
      for (const listener of listeners) {
        listener(cloneValue(event));
      }

      return cloneValue(event);
    },

    /**
     * Publish a notification to multiple users.
     * @param {{ userIds: string[], eventType: string, payload: any }} options
     */
    publishToUsers({ userIds, eventType, payload }) {
      return userIds.map((userId) =>
        this.publish({
          userId,
          eventType,
          payload
        })
      );
    },

    /**
     * Subscribe to notifications for a specific user.
     * @param {string} userId
     * @param {Function} listener
     * @returns {Function} Unsubscribe function
     */
    subscribe(userId, listener) {
      const listeners = listenersByUserId.get(userId) ?? new Set();
      listeners.add(listener);
      listenersByUserId.set(userId, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByUserId.delete(userId);
        }
      };
    },

    /**
     * Get recent published events for a user (for reconnect replay).
     * @param {string} userId
     * @returns {any[]}
     */
    getRecentEvents(userId) {
      return (eventsByUserId.get(userId) ?? []).map(cloneValue);
    },

    /**
     * Clear all state (primarily for testing).
     */
    clear() {
      listenersByUserId.clear();
      eventsByUserId.clear();
    }
  };
}
