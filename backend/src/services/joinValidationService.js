/* Purpose: Validate UC-05 join request inputs before matchmaking or lobby placement is attempted. */
import { JOIN_REJECTION_REASONS, createJoinFlowError } from '../api/errors/joinErrors.js';
import { JOIN_MATCH_TYPES, createJoinRequest } from '../models/JoinRequest.js';

const PRIVATE_LOBBY_CODE_PATTERN = /^[a-z0-9]{8,}$/i;

function normalizeOptionalString(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

/**
 * Create the join-request validation service.
 */
export function createJoinValidationService() {
  return {
    /**
     * Validate and normalize one raw join request payload.
     * @param {Record<string, unknown>} payload
     */
    validateJoinRequest(payload = {}) {
      const rawMatchType = normalizeOptionalString(payload.matchType)?.toLowerCase();
      if (![JOIN_MATCH_TYPES.RANDOM, JOIN_MATCH_TYPES.PRIVATE].includes(rawMatchType)) {
        throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
          message: 'Join matchType must be either random or private.'
        });
      }

      const lobbyCode = normalizeOptionalString(payload.lobbyCode)?.toUpperCase() ?? null;
      if (rawMatchType === JOIN_MATCH_TYPES.PRIVATE) {
        if (!lobbyCode || !PRIVATE_LOBBY_CODE_PATTERN.test(lobbyCode)) {
          throw createJoinFlowError(JOIN_REJECTION_REASONS.INVALID_CODE);
        }
      }

      const clientSessionId = normalizeOptionalString(payload.clientSessionId);

      return createJoinRequest({
        clientSessionId,
        lobbyCode,
        matchType: rawMatchType
      });
    }
  };
}
