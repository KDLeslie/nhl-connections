/* Purpose: Normalize UC-16 delivery lifecycle records for live opponent notices and reconnect-summary replacement. */

const VALID_RECIPIENT_ROLES = new Set(['connected_opponent', 'reconnecting_opponent']);
const VALID_DELIVERY_MODES = new Set(['live_notice', 'reconnect_summary']);
const VALID_DELIVERY_STATUSES = new Set([
  'pending',
  'delivered',
  'missed_due_to_disconnect',
  'replaced_by_summary'
]);

/**
 * Create one participant delivery record for an opponent usage outcome.
 * @param {{
 *   deliveredAt?: string | null,
 *   deliveryMode: 'live_notice' | 'reconnect_summary',
 *   deliveryRecordId: string,
 *   deliveryStatus: 'pending' | 'delivered' | 'missed_due_to_disconnect' | 'replaced_by_summary',
 *   recipientParticipantId: string,
 *   recipientRole: 'connected_opponent' | 'reconnecting_opponent',
 *   usageOutcomeId: string
 * }} input
 */
export function createOpponentUsageDeliveryRecord(input) {
  if (!VALID_RECIPIENT_ROLES.has(input.recipientRole)) {
    throw new TypeError('recipientRole must be connected_opponent or reconnecting_opponent.');
  }

  if (!VALID_DELIVERY_MODES.has(input.deliveryMode)) {
    throw new TypeError('deliveryMode must be live_notice or reconnect_summary.');
  }

  if (!VALID_DELIVERY_STATUSES.has(input.deliveryStatus)) {
    throw new TypeError('deliveryStatus must be a supported delivery lifecycle value.');
  }

  if (input.deliveryStatus === 'delivered' && typeof input.deliveredAt !== 'string') {
    throw new TypeError('delivered records must include deliveredAt timestamps.');
  }

  if (input.deliveryMode === 'reconnect_summary' && input.recipientRole !== 'reconnecting_opponent') {
    throw new TypeError('reconnect_summary delivery requires recipientRole=reconnecting_opponent.');
  }

  if (input.deliveryMode === 'reconnect_summary' && input.deliveryStatus !== 'replaced_by_summary') {
    throw new TypeError('reconnect_summary delivery must use deliveryStatus=replaced_by_summary.');
  }

  if (input.deliveryStatus === 'replaced_by_summary' && input.deliveryMode !== 'reconnect_summary') {
    throw new TypeError('deliveryStatus=replaced_by_summary requires deliveryMode=reconnect_summary.');
  }

  return {
    deliveredAt: input.deliveredAt ?? null,
    deliveryMode: input.deliveryMode,
    deliveryRecordId: input.deliveryRecordId,
    deliveryStatus: input.deliveryStatus,
    recipientParticipantId: input.recipientParticipantId,
    recipientRole: input.recipientRole,
    usageOutcomeId: input.usageOutcomeId
  };
}
