/* Purpose: Advance authoritative realtime match-state versions in strict server order for UC-40. */
import { createEventVersionGuard } from './eventVersionGuard.js';

/**
 * Create the monotonic realtime ordering service.
 * @param {{
 *   clock?: { now: () => Date },
 *   eventVersionGuard?: ReturnType<import('./eventVersionGuard.js').createEventVersionGuard>
 * }} options
 */
export function createMatchStateOrderingService({
  clock = {
    now: () => new Date()
  },
  eventVersionGuard = createEventVersionGuard()
} = {}) {
  return {
    advance({ appliedFromActionId = null, currentState, patch = {} }) {
      const currentVersion = currentState.stateVersion ?? 0;
      const nextVersion = currentVersion + 1;
      eventVersionGuard.assertNextVersion({
        currentVersion,
        nextVersion
      });

      return {
        appliedFromActionId,
        publishedAt: clock.now().toISOString(),
        state: {
          ...structuredClone(currentState),
          ...structuredClone(patch),
          stateVersion: nextVersion,
          updatedAt: clock.now().toISOString()
        },
        stateVersion: nextVersion
      };
    }
  };
}
