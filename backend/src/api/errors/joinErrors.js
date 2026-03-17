/* Purpose: Define UC-05 join-flow rejection reasons and map them to stable HTTP response payloads. */

export const JOIN_REJECTION_REASONS = Object.freeze({
  CONNECTION_FAILED: 'connection_failed',
  DUPLICATE_REQUEST: 'duplicate_request',
  INVALID_CODE: 'invalid_code',
  LATE_JOIN_DISALLOWED: 'late_join_disallowed',
  LOBBY_FULL: 'lobby_full',
  TIMEOUT: 'timeout'
});

const JOIN_REJECTION_DEFINITIONS = Object.freeze({
  [JOIN_REJECTION_REASONS.CONNECTION_FAILED]: {
    message: 'Could not establish the realtime session. Try again.',
    options: ['retry'],
    retryable: true,
    status: 400
  },
  [JOIN_REJECTION_REASONS.DUPLICATE_REQUEST]: {
    message: 'A join request with this client session id is already in progress.',
    options: ['wait'],
    retryable: false,
    status: 409
  },
  [JOIN_REJECTION_REASONS.INVALID_CODE]: {
    message: 'Invalid or expired lobby code.',
    options: ['retry_code_entry'],
    retryable: false,
    status: 400
  },
  [JOIN_REJECTION_REASONS.LATE_JOIN_DISALLOWED]: {
    message: 'This in-progress match does not allow late join.',
    options: ['join_different_match', 'return_to_menu'],
    retryable: false,
    status: 409
  },
  [JOIN_REJECTION_REASONS.LOBBY_FULL]: {
    message: 'The selected lobby is full.',
    options: ['join_another_match', 'return_to_menu'],
    retryable: false,
    status: 409
  },
  [JOIN_REJECTION_REASONS.TIMEOUT]: {
    message: 'No suitable match was found before timeout.',
    options: ['keep_searching', 'change_parameters', 'create_new_lobby'],
    retryable: true,
    status: 400
  }
});

/**
 * Rich join-flow domain error.
 */
export class JoinFlowError extends Error {
  /**
   * @param {{
   *   message: string,
   *   options?: string[],
   *   reason: string,
   *   retryable?: boolean,
   *   status: number
   * }} options
   */
  constructor({
    message,
    options = [],
    reason,
    retryable = false,
    status
  }) {
    super(message);
    this.name = 'JoinFlowError';
    this.options = [...options];
    this.reason = reason;
    this.retryable = retryable;
    this.status = status;
  }
}

/**
 * Create a standardized join-flow error from a rejection reason.
 * @param {string} reason
 * @param {{
 *   message?: string,
 *   options?: string[],
 *   retryable?: boolean,
 *   status?: number
 * }} overrides
 */
export function createJoinFlowError(reason, overrides = {}) {
  const definition = JOIN_REJECTION_DEFINITIONS[reason];
  if (!definition) {
    throw new Error(`Unknown join rejection reason: ${reason}`);
  }

  return new JoinFlowError({
    message: overrides.message ?? definition.message,
    options: overrides.options ?? definition.options,
    reason,
    retryable: overrides.retryable ?? definition.retryable,
    status: overrides.status ?? definition.status
  });
}

/**
 * Normalize arbitrary errors into the join rejected response contract.
 * @param {unknown} error
 */
export function toJoinRejectedResponse(error) {
  const joinError =
    error instanceof JoinFlowError
      ? error
      : createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED);
  return {
    body: {
      message: joinError.message,
      options: [...joinError.options],
      reason: joinError.reason,
      retryable: joinError.retryable,
      status: 'rejected'
    },
    status: joinError.status
  };
}
