/* Purpose: Define canonical ranked queue notification payloads and message-code mappings for UC-28. */

export const MATCHMAKING_NOTIFICATION_TYPE = Object.freeze({
  CREATION_DELAY: 'creation_delay',
  MATCHED: 'matched',
  NO_MATCH_FOUND: 'no_match_found',
  REQUEUED_AFTER_FAILURE: 'requeued_after_failure',
  SEARCH_EXPANDED: 'search_expanded',
  SEARCHING: 'searching'
});

export const MATCHMAKING_MESSAGE_CODE = Object.freeze({
  RANKED_QUEUE_CREATION_DELAY: 'RANKED_QUEUE_CREATION_DELAY',
  RANKED_QUEUE_EXPANDED: 'RANKED_QUEUE_EXPANDED',
  RANKED_QUEUE_MATCHED: 'RANKED_QUEUE_MATCHED',
  RANKED_QUEUE_NO_MATCH_FOUND: 'RANKED_QUEUE_NO_MATCH_FOUND',
  RANKED_QUEUE_REQUEUED: 'RANKED_QUEUE_REQUEUED',
  RANKED_QUEUE_SEARCHING: 'RANKED_QUEUE_SEARCHING'
});

const MESSAGE_CODE_BY_TYPE = Object.freeze({
  [MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY]: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_CREATION_DELAY,
  [MATCHMAKING_NOTIFICATION_TYPE.MATCHED]: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_MATCHED,
  [MATCHMAKING_NOTIFICATION_TYPE.NO_MATCH_FOUND]: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_NO_MATCH_FOUND,
  [MATCHMAKING_NOTIFICATION_TYPE.REQUEUED_AFTER_FAILURE]: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_REQUEUED,
  [MATCHMAKING_NOTIFICATION_TYPE.SEARCH_EXPANDED]: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_EXPANDED,
  [MATCHMAKING_NOTIFICATION_TYPE.SEARCHING]: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_SEARCHING
});

const EVENT_TYPE_BY_NOTIFICATION_TYPE = Object.freeze({
  [MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY]: 'ranked_queue_creation_delay',
  [MATCHMAKING_NOTIFICATION_TYPE.MATCHED]: 'ranked_queue_matched',
  [MATCHMAKING_NOTIFICATION_TYPE.NO_MATCH_FOUND]: 'ranked_queue_no_match_found',
  [MATCHMAKING_NOTIFICATION_TYPE.REQUEUED_AFTER_FAILURE]: 'ranked_queue_requeued',
  [MATCHMAKING_NOTIFICATION_TYPE.SEARCH_EXPANDED]: 'ranked_queue_expanded',
  [MATCHMAKING_NOTIFICATION_TYPE.SEARCHING]: 'ranked_queue_searching'
});

/**
 * Resolve a canonical message code for one notification type.
 * @param {string} notificationType
 */
export function mapNotificationTypeToMessageCode(notificationType) {
  const messageCode = MESSAGE_CODE_BY_TYPE[notificationType];

  if (!messageCode) {
    throw new Error(`Unsupported notificationType: ${notificationType}`);
  }

  return messageCode;
}

/**
 * Resolve a canonical stream event type for one notification type.
 * @param {string} notificationType
 */
export function mapNotificationTypeToEventType(notificationType) {
  const eventType = EVENT_TYPE_BY_NOTIFICATION_TYPE[notificationType];

  if (!eventType) {
    throw new Error(`Unsupported notificationType: ${notificationType}`);
  }

  return eventType;
}

/**
 * Create one player-facing matchmaking notification record.
 * @param {{
 *   matchId?: string | null,
 *   notificationId: string,
 *   notificationType: string,
 *   occurredAt: string,
 *   requestId: string,
 *   waitProgressSeconds?: number | null
 * }} options
 */
export function createMatchmakingNotification({
  matchId = null,
  notificationId,
  notificationType,
  occurredAt,
  requestId,
  waitProgressSeconds = null
}) {
  return {
    matchId,
    messageCode: mapNotificationTypeToMessageCode(notificationType),
    notificationId,
    notificationType,
    occurredAt,
    requestId,
    waitProgressSeconds
  };
}
