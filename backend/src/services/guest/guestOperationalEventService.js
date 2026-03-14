/* Purpose: Provide typed, timestamped observability events for guest-session lifecycle operations. */
import { randomUUID } from 'node:crypto';

export const GUEST_OPERATIONAL_EVENT_TYPES = Object.freeze({
  COOLDOWN_TRIGGERED: 'cooldown_triggered',
  CREATE_FAILED: 'create_failed',
  RETRY_WINDOW_EXPIRED: 'retry_window_expired',
  TERMINATED_REUSE_ATTEMPT: 'terminated_reuse_attempt'
});

/**
 * Create the guest operational-event logger.
 * @param {{
 *   clock: { now: () => Date },
 *   guestOperationalEventModel: ReturnType<import('../../models/guest/guestOperationalEventModel.js').createGuestOperationalEventModel>
 * }} options
 */
export function createGuestOperationalEventService({ clock, guestOperationalEventModel }) {
  return {
    listEvents() {
      return guestOperationalEventModel.listEvents();
    },
    /**
     * Record one guest operational event.
     * @param {{
     *   eventType: string,
     *   guestSessionId?: string | null,
     *   identityKey?: string | null,
     *   metadata?: Record<string, unknown>,
     *   occurredAt?: string
     * }} event
     */
    record(event) {
      guestOperationalEventModel.record({
        ...event,
        eventId: randomUUID(),
        occurredAt: event.occurredAt ?? clock.now().toISOString()
      });
    },
    reset() {
      guestOperationalEventModel.reset();
    }
  };
}
