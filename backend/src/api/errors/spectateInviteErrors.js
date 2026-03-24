/* Purpose: Centralize stable UC-20 spectate-invite error codes and ApiError helpers. */
import { ApiError } from '../error-handler.js';

export const SPECTATE_INVITE_ERROR_CODES = Object.freeze({
  ALREADY_INVITED: 'ALREADY_INVITED',
  ALREADY_SPECTATING: 'ALREADY_SPECTATING',
  CAPACITY_REACHED: 'CAPACITY_REACHED',
  DELIVERY_FAILED: 'DELIVERY_FAILED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_REQUEST: 'INVALID_REQUEST',
  INVITE_EXPIRED: 'INVITE_EXPIRED',
  INVITE_NOT_FOUND: 'INVITE_NOT_FOUND',
  MATCH_ENDED: 'MATCH_ENDED',
  MATCH_NOT_FOUND: 'MATCH_NOT_FOUND',
  NOT_AUTHORIZED: 'NOT_AUTHORIZED',
  REALTIME_CONNECT_FAILED: 'REALTIME_CONNECT_FAILED',
  SPECTATOR_INPUT_BLOCKED: 'SPECTATOR_INPUT_BLOCKED'
});

const DEFAULT_ERRORS = Object.freeze({
  [SPECTATE_INVITE_ERROR_CODES.ALREADY_INVITED]: {
    message: 'That friend already has an active spectate invite for this match.',
    status: 409
  },
  [SPECTATE_INVITE_ERROR_CODES.ALREADY_SPECTATING]: {
    message: 'That friend is already spectating this match.',
    status: 409
  },
  [SPECTATE_INVITE_ERROR_CODES.CAPACITY_REACHED]: {
    message: 'The spectator capacity has already been reached for this match.',
    status: 409
  },
  [SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED]: {
    message: 'The spectate invite could not be delivered right now.',
    retryable: true,
    status: 503
  },
  [SPECTATE_INVITE_ERROR_CODES.FORBIDDEN]: {
    message: 'You do not have permission to invite spectators for this match.',
    status: 403
  },
  [SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST]: {
    message: 'The spectate invite request is invalid.',
    status: 400
  },
  [SPECTATE_INVITE_ERROR_CODES.INVITE_EXPIRED]: {
    message: 'The spectate invite has expired.',
    status: 409
  },
  [SPECTATE_INVITE_ERROR_CODES.INVITE_NOT_FOUND]: {
    message: 'The requested spectate invite could not be found.',
    status: 404
  },
  [SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED]: {
    message: 'This match is no longer accepting new spectators.',
    status: 409
  },
  [SPECTATE_INVITE_ERROR_CODES.MATCH_NOT_FOUND]: {
    message: 'The requested active match could not be found.',
    status: 404
  },
  [SPECTATE_INVITE_ERROR_CODES.NOT_AUTHORIZED]: {
    message: 'You must log in before managing spectate invites.',
    status: 401
  },
  [SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED]: {
    message: 'The spectator realtime connection could not be established.',
    retryable: true,
    status: 409
  },
  [SPECTATE_INVITE_ERROR_CODES.SPECTATOR_INPUT_BLOCKED]: {
    message: 'Spectator mode - input disabled.',
    status: 403
  }
});

/**
 * Create a consistent ApiError for spectate invite routes and services.
 * @param {{
 *   code: string,
 *   details?: Record<string, unknown>,
 *   message: string,
 *   retryAfterSeconds?: number,
 *   retryable?: boolean,
 *   status: number
 * }} options
 */
export function createSpectateInviteApiError({
  code,
  details = {},
  message,
  retryAfterSeconds,
  retryable = false,
  status
}) {
  return new ApiError({
    details,
    errorCode: code,
    message,
    retryAfterSeconds,
    retryable,
    status
  });
}

/**
 * Create a stable spectate invite error from the shared catalog.
 * @param {string} code
 * @param {{
 *   details?: Record<string, unknown>,
 *   message?: string,
 *   retryAfterSeconds?: number,
 *   retryable?: boolean,
 *   status?: number
 * }} overrides
 */
export function createSpectateInviteError(code, overrides = {}) {
  const definition = DEFAULT_ERRORS[code];

  if (!definition) {
    throw new Error(`Unknown spectate invite error code: ${code}`);
  }

  return createSpectateInviteApiError({
    code,
    details: overrides.details,
    message: overrides.message ?? definition.message,
    retryAfterSeconds: overrides.retryAfterSeconds,
    retryable: overrides.retryable ?? definition.retryable ?? false,
    status: overrides.status ?? definition.status
  });
}
