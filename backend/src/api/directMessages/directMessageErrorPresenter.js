/* Purpose: Build UC-24 direct-message errors and wire responses consistently across routes and tests. */
import { ApiError } from '../error-handler.js';

const DIRECT_MESSAGE_ERROR_DEFINITIONS = Object.freeze({
  DIRECT_MESSAGE_CLIENT_MESSAGE_ID_INVALID: {
    message: 'A valid clientMessageId is required.',
    retryable: true,
    status: 400
  },
  DIRECT_MESSAGE_FORBIDDEN: {
    message: 'Only confirmed registered friends can exchange direct messages.',
    retryable: false,
    status: 403
  },
  DIRECT_MESSAGE_HISTORY_UNAVAILABLE: {
    message: 'Chat history unavailable.',
    retryable: true,
    status: 503
  },
  DIRECT_MESSAGE_MESSAGE_EMPTY: {
    message: 'Message cannot be empty.',
    retryable: true,
    status: 400
  },
  DIRECT_MESSAGE_MESSAGE_TOO_LONG: {
    message: 'Message is too long. Maximum 500 characters.',
    retryable: true,
    status: 400
  },
  DIRECT_MESSAGE_MESSAGE_UNSUPPORTED_CHARACTERS: {
    message: 'Message contains unsupported characters.',
    retryable: true,
    status: 400
  },
  DIRECT_MESSAGE_MODERATION_BLOCKED: {
    message: 'Message blocked by direct-message policy.',
    retryable: false,
    status: 403
  },
  DIRECT_MESSAGE_MODERATION_EVENT_NOT_FOUND: {
    message: 'Moderation event not found.',
    retryable: false,
    status: 404
  },
  DIRECT_MESSAGE_MODERATION_FORBIDDEN: {
    message: 'Requester lacks moderation audit access.',
    retryable: false,
    status: 403
  },
  DIRECT_MESSAGE_MODERATION_UNAVAILABLE: {
    message: 'Direct-message moderation is temporarily unavailable.',
    retryable: true,
    status: 503
  },
  DIRECT_MESSAGE_RATE_LIMITED: {
    message: 'You have reached the direct-message send limit. Please try again shortly.',
    retryable: true,
    status: 429
  },
  DIRECT_MESSAGE_STORAGE_UNAVAILABLE: {
    message: 'Message not sent.',
    retryable: true,
    status: 503
  },
  DIRECT_MESSAGE_THREAD_NOT_FOUND: {
    message: 'Eligible friend thread not found.',
    retryable: false,
    status: 404
  },
  DIRECT_MESSAGE_UNAUTHENTICATED: {
    message: 'Authentication required.',
    retryable: false,
    status: 401
  },
  DUPLICATE_MESSAGE: {
    message: 'Duplicate message suppressed.',
    retryable: false,
    status: 409
  },
  RATE_LIMITED: {
    message: 'You have reached the direct-message send limit. Please try again shortly.',
    retryable: true,
    status: 429
  }
});

/**
 * Create a structured direct-message ApiError.
 * @param {keyof typeof DIRECT_MESSAGE_ERROR_DEFINITIONS} errorCode
 * @param {{
 *   details?: Record<string, unknown>,
 *   message?: string,
 *   retryAfterSeconds?: number,
 *   retryable?: boolean,
 *   status?: number
 * }} overrides
 */
export function createDirectMessageError(errorCode, overrides = {}) {
  const definition = DIRECT_MESSAGE_ERROR_DEFINITIONS[errorCode];
  if (!definition) {
    throw new Error(`Unknown direct-message error code: ${errorCode}`);
  }

  return new ApiError({
    details: overrides.details ?? {},
    errorCode,
    message: overrides.message ?? definition.message,
    retryAfterSeconds: overrides.retryAfterSeconds,
    retryable: overrides.retryable ?? definition.retryable,
    status: overrides.status ?? definition.status
  });
}

