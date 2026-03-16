/* Purpose: Provide a socket-like direct-message thread subscription helper for UC-24 tests and UI wiring. */

/**
 * Create the direct-message channel helper.
 * @param {{
 *   directMessageBroadcaster: ReturnType<import('./directMessageBroadcaster.js').createDirectMessageBroadcaster>,
 *   directMessageService: ReturnType<import('../../services/directMessages/directMessageService.js').createDirectMessageService>
 * }} options
 */
export function createDirectMessageChannel({
  directMessageBroadcaster,
  directMessageService
}) {
  return {
    subscribe({ threadId, userId }, listener) {
      const unsubscribe = directMessageBroadcaster.subscribe({
        threadId,
        userId
      }, listener);

      const presentedMessages = directMessageService.presentPendingMessages({
        recipientId: userId,
        threadId
      });
      for (const message of presentedMessages) {
        directMessageBroadcaster.publish({
          eventType: 'dm.message.received',
          payload: {
            message,
            threadId
          },
          threadId,
          userId
        });
      }

      return unsubscribe;
    }
  };
}
