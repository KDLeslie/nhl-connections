/* Purpose: Enforce UC-05 duplicate-join suppression keyed by player identity and client session id. */
import { JOIN_REJECTION_REASONS, createJoinFlowError } from '../api/errors/joinErrors.js';

function cloneValue(value) {
  return structuredClone(value);
}

function buildStorageKey(playerIdentity, clientSessionId) {
  return `${playerIdentity}::${clientSessionId}`;
}

function buildFingerprint(joinRequest) {
  return `${joinRequest.matchType}:${joinRequest.lobbyCode ?? ''}`;
}

/**
 * Create the join deduplication service.
 */
export function createJoinDeduplicationService() {
  const resultsByKey = new Map();

  return {
    /**
     * Resolve a cached join result for the same request or execute/store a new one.
     * @param {{
     *   execute: () => Promise<Record<string, unknown>> | Record<string, unknown>,
     *   joinRequest: {
     *     clientSessionId?: string | null,
     *     lobbyCode?: string | null,
     *     matchType: string
     *   },
     *   playerIdentity: string
     * }} options
     */
    async resolveOrStore({
      execute,
      joinRequest,
      playerIdentity
    }) {
      if (!joinRequest.clientSessionId) {
        return execute();
      }

      const storageKey = buildStorageKey(playerIdentity, joinRequest.clientSessionId);
      const fingerprint = buildFingerprint(joinRequest);
      const existing = resultsByKey.get(storageKey);

      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          throw createJoinFlowError(JOIN_REJECTION_REASONS.DUPLICATE_REQUEST, {
            message:
              'This clientSessionId is already associated with a different join request.'
          });
        }

        return cloneValue(existing.result);
      }

      const result = await execute();
      resultsByKey.set(storageKey, {
        fingerprint,
        result: cloneValue(result)
      });
      return cloneValue(result);
    }
  };
}
