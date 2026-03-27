/* Purpose: Enforce UC-43 replay rejection using a fixed 100ms fingerprint window. */
import { REPLAY_WINDOW_MS } from '../../validation/authoritative-state/replayPolicy.js';

/**
 * Create the replay detection service.
 * @param {{
 *   clock: { now: () => Date }
 * }} options
 */
export function createReplayDetectionService({
  clock
}) {
  const acceptedAtByFingerprint = new Map();

  return {
    rememberAccepted(fingerprint) {
      acceptedAtByFingerprint.set(fingerprint, clock.now().toISOString());
    },
    wasReplay(fingerprint) {
      const acceptedAt = acceptedAtByFingerprint.get(fingerprint);
      if (!acceptedAt) {
        return false;
      }

      return clock.now().getTime() - Date.parse(acceptedAt) <= REPLAY_WINDOW_MS;
    }
  };
}

