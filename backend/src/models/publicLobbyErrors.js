/* Purpose: Define shared UC-18 public-lobby error codes and their stable API mappings. */
import { ApiError } from '../api/error-handler.js';
import { PUBLIC_LOBBY_CONFIG } from '../config/publicLobbyConfig.js';

export const PUBLIC_LOBBY_ERROR_CODES = Object.freeze({
  DUPLICATE_REQUEST: 'DUPLICATE_REQUEST',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_PREFERENCES: 'INVALID_PREFERENCES',
  LOBBY_FULL: 'LOBBY_FULL',
  LOBBY_NOT_FOUND: 'LOBBY_NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  REALTIME_CONNECT_FAILED: 'REALTIME_CONNECT_FAILED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  UNAUTHORIZED: 'UNAUTHORIZED'
});

const PUBLIC_LOBBY_ERROR_DEFINITIONS = Object.freeze({
  [PUBLIC_LOBBY_ERROR_CODES.DUPLICATE_REQUEST]: {
    message: 'The supplied join request conflicts with a recent idempotent submission.',
    retryable: false,
    status: 409
  },
  [PUBLIC_LOBBY_ERROR_CODES.FORBIDDEN]: {
    message: 'This session role is not allowed to join public matchmaking.',
    retryable: false,
    status: 403
  },
  [PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES]: {
    message: 'The supplied matchmaking preferences are invalid.',
    retryable: false,
    status: 400
  },
  [PUBLIC_LOBBY_ERROR_CODES.LOBBY_FULL]: {
    message: 'The selected public lobby became full before the slot could be reserved.',
    retryAfterSeconds: PUBLIC_LOBBY_CONFIG.retryAfterSeconds,
    retryable: true,
    status: 409
  },
  [PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND]: {
    message: 'The requested public lobby could not be found.',
    retryable: false,
    status: 404
  },
  [PUBLIC_LOBBY_ERROR_CODES.RATE_LIMITED]: {
    message: 'Too many public-lobby requests were sent in a short period.',
    retryAfterSeconds: PUBLIC_LOBBY_CONFIG.retryAfterSeconds,
    retryable: true,
    status: 429
  },
  [PUBLIC_LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED]: {
    message: 'The realtime lobby connection failed before the join completed.',
    retryAfterSeconds: PUBLIC_LOBBY_CONFIG.retryAfterSeconds,
    retryable: true,
    status: 503
  },
  [PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE]: {
    message: 'Public matchmaking is temporarily unavailable.',
    retryAfterSeconds: PUBLIC_LOBBY_CONFIG.retryAfterSeconds,
    retryable: true,
    status: 503
  },
  [PUBLIC_LOBBY_ERROR_CODES.UNAUTHORIZED]: {
    message: 'Sign in or start a guest session before joining a public lobby.',
    retryable: false,
    status: 401
  }
});

/**
 * Create the stable API error for a UC-18 public-lobby failure.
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
export function createPublicLobbyError(errorCode, overrides = {}) {
  const definition = PUBLIC_LOBBY_ERROR_DEFINITIONS[errorCode];

  if (!definition) {
    throw new Error(`Unknown public lobby error code: ${errorCode}`);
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
