/* Purpose: Map UC-17 lobby domain failures onto stable API errors and retry semantics. */
import { ApiError } from '../api/error-handler.js';
import { LOBBY_LIMITS } from '../config/lobby.js';
import { LOBBY_ERROR_CODES } from '../types/lobby.js';

const DEFAULT_ERRORS = Object.freeze({
  [LOBBY_ERROR_CODES.DUPLICATE_REQUEST]: {
    message: 'The create-lobby request conflicts with a recent idempotent submission.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.DELIVERY_FAILED]: {
    message: 'The invite notification could not be delivered, but retrying is allowed.',
    retryable: true,
    status: 503
  },
  [LOBBY_ERROR_CODES.FRIEND_ALREADY_IN_LOBBY]: {
    message: 'That friend is already in the lobby.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.FRIEND_ALREADY_INVITED]: {
    message: 'That friend already has an active invite for this lobby.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.INVALID_INVITE_CODE]: {
    message: 'A valid private-lobby invite code is required.',
    retryable: false,
    status: 400
  },
  [LOBBY_ERROR_CODES.INVALID_INVITE_REQUEST]: {
    message: 'The invite request is missing required friend identifiers.',
    retryable: false,
    status: 400
  },
  [LOBBY_ERROR_CODES.INVALID_PARTICIPANT_ID]: {
    message: 'A valid lobby participantId is required.',
    retryable: false,
    status: 400
  },
  [LOBBY_ERROR_CODES.INVALID_SETTINGS]: {
    message: 'The requested lobby settings are outside the supported bounds.',
    retryable: false,
    status: 400
  },
  [LOBBY_ERROR_CODES.INVITE_EXPIRED]: {
    message: 'The requested invite expired before it could be accepted.',
    retryable: false,
    status: 410
  },
  [LOBBY_ERROR_CODES.INVITE_NOT_FOUND]: {
    message: 'The requested invite could not be found.',
    retryable: false,
    status: 404
  },
  [LOBBY_ERROR_CODES.INVITE_PERMISSION_REQUIRED]: {
    message: 'Only lobby participants with invite permission may send or accept this invite.',
    retryable: false,
    status: 403
  },
  [LOBBY_ERROR_CODES.LATE_JOIN_DENIED]: {
    message: 'This lobby no longer allows late joins.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.LOBBY_CLOSE_FORBIDDEN]: {
    message: 'Only the host may stop hosting this private lobby.',
    retryable: false,
    status: 403
  },
  [LOBBY_ERROR_CODES.LOBBY_FULL]: {
    message: 'This lobby is already full.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.LOBBY_NOT_READY]: {
    message: 'This lobby must be connected and include at least two active players before starting a match.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.LOBBY_START_FORBIDDEN]: {
    message: 'Only the host may start the match for this private lobby.',
    retryable: false,
    status: 403
  },
  [LOBBY_ERROR_CODES.LOBBY_EXPIRED]: {
    message: 'The private lobby expired before the host reconnected.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.LOBBY_FORBIDDEN]: {
    message: 'Only the host of this private lobby may perform that action.',
    retryable: false,
    status: 403
  },
  [LOBBY_ERROR_CODES.LOBBY_ID_COLLISION]: {
    message: 'The lobby service could not allocate a unique lobby identifier in time.',
    retryable: true,
    status: 409
  },
  [LOBBY_ERROR_CODES.LOBBY_NOT_FOUND]: {
    message: 'The requested private lobby could not be found.',
    retryable: false,
    status: 404
  },
  [LOBBY_ERROR_CODES.PARTICIPANT_NOT_FOUND]: {
    message: 'The requested lobby participant could not be found.',
    retryable: false,
    status: 404
  },
  [LOBBY_ERROR_CODES.PARTICIPANT_REMOVAL_FORBIDDEN]: {
    message: 'Participants can only be removed before the match starts, and the host cannot be removed.',
    retryable: false,
    status: 409
  },
  [LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED]: {
    message: 'The realtime lobby connection failed, but the lobby can be retried without re-creation.',
    retryAfterSeconds: LOBBY_LIMITS.retryAfterSeconds,
    retryable: true,
    status: 503
  },
  [LOBBY_ERROR_CODES.REQUEST_RATE_LIMITED]: {
    message: 'Too many private-lobby requests were sent in a short period.',
    retryable: true,
    status: 429
  }
});

/**
 * Create the lobby error catalog and API-error mapper.
 */
export function createLobbyErrorCatalog() {
  return {
    /**
     * Convert a lobby-domain error code into a stable ApiError.
     * @param {string} errorCode
     * @param {{
     *   details?: Record<string, unknown>,
     *   fieldErrors?: Array<{ field: string, reason: string, message: string }>,
     *   message?: string,
     *   retryAfterSeconds?: number,
     *   retryable?: boolean,
     *   status?: number
     * }} overrides
     */
    create(errorCode, overrides = {}) {
      const definition = DEFAULT_ERRORS[errorCode];

      if (!definition) {
        throw new Error(`Unknown lobby error code: ${errorCode}`);
      }

      return new ApiError({
        details: overrides.details,
        errorCode,
        fieldErrors: overrides.fieldErrors ?? [],
        message: overrides.message ?? definition.message,
        retryAfterSeconds: overrides.retryAfterSeconds ?? definition.retryAfterSeconds,
        retryable: overrides.retryable ?? definition.retryable,
        status: overrides.status ?? definition.status
      });
    }
  };
}
