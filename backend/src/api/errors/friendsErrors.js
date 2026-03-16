/* Purpose: Centralize stable friends-flow error codes and ApiError helpers for UC-21. */
import { ApiError } from '../error-handler.js';

export const FRIENDS_ERROR_CODES = Object.freeze({
  ALREADY_FRIENDS: 'ALREADY_FRIENDS',
  DUPLICATE_REQUEST: 'DUPLICATE_REQUEST',
  FRIENDS_SERVICE_UNAVAILABLE: 'FRIENDS_SERVICE_UNAVAILABLE',
  INVALID_REQUEST: 'INVALID_REQUEST',
  MAX_FRIENDS_REACHED: 'MAX_FRIENDS_REACHED',
  NOT_FRIENDS: 'NOT_FRIENDS',
  REQUEST_EXPIRED: 'REQUEST_EXPIRED',
  REQUEST_NOT_FOUND: 'REQUEST_NOT_FOUND',
  SELF_ADD_NOT_ALLOWED: 'SELF_ADD_NOT_ALLOWED',
  USER_NOT_FOUND: 'USER_NOT_FOUND'
});

/**
 * Create a consistent ApiError for friends routes and services.
 * @param {{
 *   code: string,
 *   details?: Record<string, unknown>,
 *   message: string,
 *   retryable?: boolean,
 *   status: number
 * }} options
 */
export function createFriendsApiError({
  code,
  details = {},
  message,
  retryable = false,
  status
}) {
  return new ApiError({
    details,
    errorCode: code,
    message,
    retryable,
    status
  });
}

/**
 * Create the retryable friends-service unavailable error.
 * @param {string} [message]
 */
export function createFriendsUnavailableError(message = 'Friends list unavailable.') {
  return createFriendsApiError({
    code: FRIENDS_ERROR_CODES.FRIENDS_SERVICE_UNAVAILABLE,
    message,
    retryable: true,
    status: 503
  });
}

