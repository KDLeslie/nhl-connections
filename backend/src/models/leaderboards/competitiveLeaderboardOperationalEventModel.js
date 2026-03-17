/* Purpose: Persist reviewable competitive-leaderboard operational events for UC-29 diagnostics. */
import { randomUUID } from 'node:crypto';

/**
 * Create an in-memory operational-event model for leaderboard retrieval diagnostics.
 */
export function createCompetitiveLeaderboardOperationalEventModel() {
  const events = [];

  function cloneEvent(event) {
    return {
      ...event,
      metadata: {
        ...event.metadata
      }
    };
  }

  return {
    create(event) {
      const createdEvent = {
        eventId: event.eventId ?? randomUUID(),
        eventType: event.eventType,
        metadata: event.metadata ?? {},
        occurredAt: event.occurredAt,
        requestId: event.requestId,
        viewQualifier: event.viewQualifier ?? null,
        viewScope: event.viewScope
      };

      events.push(createdEvent);
      return cloneEvent(createdEvent);
    },
    list() {
      return events.map(cloneEvent);
    }
  };
}
