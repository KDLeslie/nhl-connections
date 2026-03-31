/* Purpose: Store secret-safe UC-26 operational events for match rating workflows. */
import { randomUUID } from 'node:crypto';

/**
 * Create an in-memory operational-event model for match rating incidents.
 */
export function createMatchRatingOperationalEventModel() {
  const events = [];

  function cloneMetadata(metadata) {
    if (metadata && typeof metadata === 'object') {
      return structuredClone(metadata);
    }
    return metadata;
  }

  function cloneEvent(event) {
    return {
      ...event,
      metadata: cloneMetadata(event.metadata)
    };
  }

  return {
    clear() {
      events.length = 0;
    },
    create(event) {
      const createdEvent = {
        correlationProcessingRequestId: event.correlationProcessingRequestId,
        eventId: event.eventId ?? randomUUID(),
        eventType: event.eventType,
        matchId: event.matchId,
        metadata: event.metadata ?? {},
        occurredAt: event.occurredAt,
        participantAccountId: event.participantAccountId ?? null
      };
      events.push(createdEvent);
      return cloneEvent(createdEvent);
    },
    list() {
      return events.map(cloneEvent);
    }
  };
}
