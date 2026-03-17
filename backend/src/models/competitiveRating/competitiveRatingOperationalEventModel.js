/* Purpose: Store secret-safe operational events for UC-25 outage and duplicate-init evidence. */
import { randomUUID } from 'node:crypto';

/**
 * Create an in-memory operational event model for competitive-rating incidents.
 */
export function createCompetitiveRatingOperationalEventModel() {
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
    clear() {
      events.length = 0;
    },
    create(event) {
      const createdEvent = {
        accountId: event.accountId ?? null,
        correlationRequestId: event.correlationRequestId,
        eventId: event.eventId ?? randomUUID(),
        eventType: event.eventType,
        metadata: event.metadata ?? {},
        occurredAt: event.occurredAt,
        sourceContext: event.sourceContext
      };
      events.push(createdEvent);
      return cloneEvent(createdEvent);
    },
    list() {
      return events.map(cloneEvent);
    }
  };
}
