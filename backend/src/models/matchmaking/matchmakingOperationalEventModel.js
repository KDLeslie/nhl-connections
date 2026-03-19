/* Purpose: Define reviewable ranked-matchmaking operational event types and record constructors for UC-28. */

export const MATCHMAKING_OPERATIONAL_EVENT_TYPE = Object.freeze({
  ASSIGNMENT_ABANDONED: 'assignment_abandoned',
  ASSIGNMENT_CREATION_FAILED: 'assignment_creation_failed',
  DUPLICATE_ASSIGNMENT_PREVENTED: 'duplicate_assignment_prevented',
  REQUEST_TIMED_OUT: 'request_timed_out',
  SEARCH_BAND_EXPANDED: 'search_band_expanded'
});

/**
 * Create one operational-event record for ranked queue observability.
 * @param {{
 *   eventId: string,
 *   eventType: string,
 *   metadata?: Record<string, unknown>,
 *   occurredAt: string,
 *   relatedOpponentRequestId?: string | null,
 *   requestId: string
 * }} options
 */
export function createMatchmakingOperationalEvent({
  eventId,
  eventType,
  metadata = {},
  occurredAt,
  relatedOpponentRequestId = null,
  requestId
}) {
  return {
    eventId,
    eventType,
    metadata: structuredClone(metadata),
    occurredAt,
    relatedOpponentRequestId,
    requestId
  };
}
