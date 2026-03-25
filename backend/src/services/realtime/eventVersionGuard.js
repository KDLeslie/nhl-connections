/* Purpose: Build versioned realtime envelopes and reject stale authoritative events for UC-40. */
import { ApiError } from '../../api/error-handler.js';
import { createMatchStateVersion } from '../../models/realtime/matchStateVersion.js';

/**
 * Create realtime version helpers for authoritative events.
 */
export function createEventVersionGuard() {
  return {
    assertNextVersion({ currentVersion, nextVersion }) {
      if (nextVersion !== currentVersion + 1) {
        throw new ApiError({
          details: {
            currentVersion,
            nextVersion
          },
          errorCode: 'realtime_version_gap',
          message: 'Realtime match-state versions must advance one step at a time.',
          status: 409
        });
      }
    },
    createEventEnvelope({
      appliedFromActionId = null,
      batchWindowMs = 0,
      batched = false,
      matchId,
      publishedAt,
      state,
      stateVersion
    }) {
      const version = createMatchStateVersion({
        appliedFromActionId,
        matchId,
        publishedAt,
        state,
        stateVersion
      });

      return {
        eventType: 'authoritative_state_updated',
        payload: {
          appliedFromActionId: version.appliedFromActionId,
          batchWindowMs: batched ? batchWindowMs : 0,
          batched,
          matchId: version.matchId,
          publishedAt: version.publishedAt,
          state: version.state,
          stateVersion: version.stateVersion
        }
      };
    },
    shouldApplyIncomingVersion({ highestAppliedVersion, incomingVersion }) {
      return incomingVersion >= highestAppliedVersion;
    }
  };
}
