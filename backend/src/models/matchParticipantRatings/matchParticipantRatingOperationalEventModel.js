/* Purpose: Store secret-safe UC-027 operational events for retry failures and participant-alignment suppression. */
import { randomUUID } from 'node:crypto';

/**
 * Create an in-memory operational-event model for participant-rating incidents.
 */
export function createMatchParticipantRatingOperationalEventModel() {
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
        affectedParticipantId: event.affectedParticipantId ?? null,
        eventId: event.eventId ?? randomUUID(),
        eventType: event.eventType,
        matchId: event.matchId,
        metadata: event.metadata ?? {},
        occurredAt: event.occurredAt,
        requestId: event.requestId
      };
      events.push(createdEvent);
      return cloneEvent(createdEvent);
    },
    list() {
      return events.map(cloneEvent);
    }
  };
}
