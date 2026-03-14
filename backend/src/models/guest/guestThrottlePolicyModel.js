/* Purpose: Persist temporary guest-session failure-window and cooldown state for throttling decisions. */

/**
 * Clone persisted throttle state before returning it.
 * @param {Record<string, unknown> | null} value
 */
function clone(value) {
  return value ? structuredClone(value) : null;
}

/**
 * Create an in-memory model for guest-session cooldown policy state.
 */
export function createGuestThrottlePolicyModel() {
  const states = new Map();

  return {
    clear(identityKey) {
      states.delete(identityKey);
    },
    countAll() {
      return states.size;
    },
    /**
     * Find the throttle state for one anonymous identity key.
     * @param {string} identityKey
     */
    findByIdentityKey(identityKey) {
      return clone(states.get(identityKey) ?? null);
    },
    listAll() {
      return [...states.values()].map((state) => clone(state));
    },
    /**
     * Persist a new throttle state snapshot.
     * @param {{
     *   cooldownUntil: string | null,
     *   failedAttemptsInWindow: number,
     *   failureWindowStartAt: string,
     *   identityKey: string,
     *   lastThrottleEventAt: string | null
     * }} state
     */
    save(state) {
      states.set(state.identityKey, structuredClone(state));
      return clone(state);
    }
  };
}
