/* Purpose: Normalize accepted direct-message records and delivery states for UC-24. */
import { randomUUID } from 'node:crypto';

export const DIRECT_MESSAGE_DELIVERY_STATE = Object.freeze({
  DELIVERED_ONLINE: 'delivered_online',
  PENDING_OFFLINE_DELIVERY: 'pending_offline_delivery',
  PRESENTED_AFTER_RECONNECT: 'presented_after_reconnect'
});

export const DIRECT_MESSAGE_MODERATION_STATE = Object.freeze({
  ACCEPTED: 'accepted',
  BLOCKED: 'blocked'
});

/**
 * Create a stable direct-message record.
 * @param {{
 *   clientMessageId: string,
 *   content: string,
 *   createdAt?: string,
 *   deliveryState: string,
 *   messageId?: string,
 *   moderationState?: string,
 *   recipientId: string,
 *   senderId: string,
 *   threadId: string
 * }} options
 */
export function createDirectMessage({
  clientMessageId,
  content,
  createdAt = new Date().toISOString(),
  deliveryState,
  messageId = randomUUID(),
  moderationState = DIRECT_MESSAGE_MODERATION_STATE.ACCEPTED,
  recipientId,
  senderId,
  threadId
}) {
  return {
    clientMessageId,
    content,
    createdAt,
    deliveryState,
    messageId,
    moderationState,
    recipientId,
    senderId,
    threadId
  };
}

