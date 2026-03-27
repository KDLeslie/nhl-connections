/* Purpose: Provide reusable UC-43 action, audit, and resync test helpers on top of the realtime harness. */
import { getJson, postRealtimeMatchAction, postRealtimeMatchResync } from './http.js';
import { createRealtimeMatchHarness } from './realtime-match-fixtures.js';

/**
 * Create one UC-43 harness with convenience helpers.
 */
export async function createUc43Harness() {
  const harness = await createRealtimeMatchHarness();

  return {
    ...harness,
    getSuspiciousAuditFeed(headers, query = '') {
      return getJson(harness.app, `/api/matches/${harness.matchId}/suspicious-actions${query}`, headers);
    },
    getSuspiciousAuditSummary(headers) {
      return getJson(harness.app, `/api/matches/${harness.matchId}/suspicious-actions/summary`, headers);
    },
    postAction(payload, headers) {
      return postRealtimeMatchAction(harness.app, harness.matchId, payload, headers);
    },
    postResync(payload, headers) {
      return postRealtimeMatchResync(harness.app, harness.matchId, payload, headers);
    }
  };
}
