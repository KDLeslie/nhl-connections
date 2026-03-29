/* Purpose: Normalize UC-15 participant-scoped delivery records for explicit, state-only, and reconnect replacement behavior. */

const VALID_RECIPIENT_ROLES = new Set([
  'initiating_player',
  'directly_affected_participant',
  'state_only_participant'
]);
const VALID_DELIVERY_MODES = new Set([
  'live_explicit_message',
  'live_state_only',
  'reconnect_summary'
]);
const VALID_DELIVERY_STATUSES = new Set([
  'pending',
  'delivered',
  'missed_due_to_disconnect',
  'replaced_by_reconnect_summary'
]);

/**
 * Create one participant delivery record for a feedback outcome.
 * @param {{
 *   deliveredAt?: string | null,
 *   deliveryMode: 'live_explicit_message' | 'live_state_only' | 'reconnect_summary',
 *   deliveryRecordId: string,
 *   deliveryStatus: 'pending' | 'delivered' | 'missed_due_to_disconnect' | 'replaced_by_reconnect_summary',
 *   feedbackOutcomeId: string,
 *   recipientParticipantId: string,
 *   recipientRoleInOutcome: 'initiating_player' | 'directly_affected_participant' | 'state_only_participant'
 * }} input
 */
export function createFeedbackDeliveryRecord(input) {
  if (!VALID_RECIPIENT_ROLES.has(input.recipientRoleInOutcome)) {
    throw new TypeError('recipientRoleInOutcome must be a supported participant role.');
  }

  if (!VALID_DELIVERY_MODES.has(input.deliveryMode)) {
    throw new TypeError('deliveryMode must be one of the supported delivery modes.');
  }

  if (!VALID_DELIVERY_STATUSES.has(input.deliveryStatus)) {
    throw new TypeError('deliveryStatus must be one of the supported delivery statuses.');
  }

  if (
    input.recipientRoleInOutcome === 'state_only_participant' &&
    input.deliveryMode === 'live_explicit_message'
  ) {
    throw new TypeError('state-only participants must not receive live explicit messages.');
  }

  if (input.deliveryStatus === 'delivered' && typeof input.deliveredAt !== 'string') {
    throw new TypeError('delivered records must include deliveredAt timestamps.');
  }

  return {
    deliveredAt: input.deliveredAt ?? null,
    deliveryMode: input.deliveryMode,
    deliveryRecordId: input.deliveryRecordId,
    deliveryStatus: input.deliveryStatus,
    feedbackOutcomeId: input.feedbackOutcomeId,
    recipientParticipantId: input.recipientParticipantId,
    recipientRoleInOutcome: input.recipientRoleInOutcome
  };
}
