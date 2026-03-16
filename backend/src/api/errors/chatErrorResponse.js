/* Purpose: Build UC-23 structured chat errors consistently across HTTP and realtime surfaces. */
import { ApiError } from '../error-handler.js';

const CHAT_ERROR_DEFINITIONS = Object.freeze({
  CHAT_CLIENT_MESSAGE_ID_INVALID: {
    category: 'validation',
    message: 'A valid clientMessageId is required.',
    retryable: true,
    status: 400
  },
  CHAT_DISABLED: {
    category: 'availability',
    message: 'Lobby chat is unavailable in this lobby.',
    retryable: false,
    status: 423
  },
  CHAT_HISTORY_FORBIDDEN: {
    category: 'authorization',
    message: 'You are banned from lobby chat.',
    retryable: false,
    status: 403
  },
  CHAT_HISTORY_UNAVAILABLE: {
    category: 'dependency',
    message: 'Recent lobby chat is unavailable right now.',
    retryable: true,
    status: 503
  },
  CHAT_LOCKED: {
    category: 'availability',
    message: 'Lobby chat is locked for this match.',
    retryable: false,
    status: 423
  },
  CHAT_MESSAGE_BLOCKED: {
    category: 'moderation',
    message: 'Message blocked by chat policy.',
    retryable: false,
    status: 403
  },
  CHAT_MESSAGE_EMPTY: {
    category: 'validation',
    message: 'Message cannot be empty.',
    retryable: true,
    status: 400
  },
  CHAT_MESSAGE_TOO_LONG: {
    category: 'validation',
    message: 'Message is too long. Maximum 500 characters.',
    retryable: true,
    status: 400
  },
  CHAT_MESSAGE_UNSUPPORTED_CHARACTERS: {
    category: 'validation',
    message: 'Message contains unsupported characters.',
    retryable: true,
    status: 400
  },
  CHAT_MODERATION_UNAVAILABLE: {
    category: 'dependency',
    message: 'Chat moderation is temporarily unavailable.',
    retryAfterSeconds: 5,
    retryable: true,
    status: 503
  },
  CHAT_NOT_FOUND: {
    category: 'authorization',
    message: 'The requested lobby chat could not be found.',
    retryable: false,
    status: 404
  },
  CHAT_RATE_LIMITED: {
    category: 'rate_limit',
    message: 'Slow down. Try again in 15s.',
    retryAfterSeconds: 15,
    retryable: true,
    status: 429
  },
  CHAT_SEND_BANNED: {
    category: 'authorization',
    message: 'You are banned from lobby chat.',
    retryable: false,
    status: 403
  },
  CHAT_SEND_MUTED: {
    category: 'authorization',
    message: 'You are muted and cannot send lobby messages.',
    retryable: false,
    status: 403
  },
  CHAT_UNAUTHENTICATED: {
    category: 'authentication',
    message: 'Authentication is required to access lobby chat.',
    retryable: false,
    status: 401
  }
});

function extractErrorShape(error) {
  if (!(error instanceof ApiError)) {
    return {
      category: 'dependency',
      details: undefined,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.',
      retryable: false,
      status: 500
    };
  }

  const category = error.details?.category ?? 'dependency';
  return {
    category,
    cooldownEndsAt: error.details?.cooldownEndsAt,
    details: error.details?.details,
    errorCode: error.errorCode,
    message: error.message,
    retryAfterSeconds: error.retryAfterSeconds,
    retryable: Boolean(error.retryable),
    status: error.status
  };
}

/**
 * Create a structured chat ApiError.
 * @param {keyof typeof CHAT_ERROR_DEFINITIONS} errorCode
 * @param {{
 *   category?: string,
 *   cooldownEndsAt?: string,
 *   details?: Record<string, unknown>,
 *   message?: string,
 *   retryAfterSeconds?: number,
 *   retryable?: boolean,
 *   status?: number
 * }} overrides
 */
export function createChatError(errorCode, overrides = {}) {
  const definition = CHAT_ERROR_DEFINITIONS[errorCode];
  if (!definition) {
    throw new Error(`Unknown chat error code: ${errorCode}`);
  }

  const details = overrides.details ?? undefined;
  return new ApiError({
    details: {
      category: overrides.category ?? definition.category,
      ...(typeof overrides.cooldownEndsAt === 'string'
        ? { cooldownEndsAt: overrides.cooldownEndsAt }
        : {}),
      ...(details ? { details } : {})
    },
    errorCode,
    message: overrides.message ?? definition.message,
    retryAfterSeconds: overrides.retryAfterSeconds ?? definition.retryAfterSeconds,
    retryable: overrides.retryable ?? definition.retryable,
    status: overrides.status ?? definition.status
  });
}

/**
 * Convert an error into the UC-23 wire response shape.
 * @param {unknown} error
 */
export function toChatErrorResponse(error) {
  const normalized = extractErrorShape(error);
  return {
    body: {
      category: normalized.category,
      ...(typeof normalized.cooldownEndsAt === 'string'
        ? { cooldownEndsAt: normalized.cooldownEndsAt }
        : {}),
      ...(normalized.details ? { details: normalized.details } : {}),
      errorCode: normalized.errorCode,
      message: normalized.message,
      ...(typeof normalized.retryAfterSeconds === 'number'
        ? { retryAfterSeconds: normalized.retryAfterSeconds }
        : {}),
      retryable: normalized.retryable
    },
    status: normalized.status
  };
}

/**
 * Create an Express error handler that emits the UC-23 chat error shape.
 */
export function createChatErrorHandler() {
  return (error, _request, response, next) => {
    void next;
    const { body, status } = toChatErrorResponse(error);
    response.status(status).json(body);
  };
}
