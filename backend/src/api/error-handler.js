/* Purpose: Normalize API errors into stable JSON responses for the registration feature. */

/**
 * Rich error type for route handlers and services.
 */
export class ApiError extends Error {
  /**
 * @param {{
  *   status: number,
  *   errorCode: string,
  *   message: string,
  *   details?: Record<string, unknown>,
  *   fieldErrors?: Array<{ field: string, reason: string, message: string }>,
  *   retryAfterHuman?: string,
  *   retryAfterSeconds?: number,
  *   retryable?: boolean
   * }} options
   */
  constructor({
    status,
    errorCode,
    message,
    details = {},
    fieldErrors = [],
    retryAfterHuman,
    retryAfterSeconds,
    retryable = false
  }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
    this.fieldErrors = fieldErrors;
    this.retryAfterHuman = retryAfterHuman;
    this.retryAfterSeconds = retryAfterSeconds;
    this.retryable = retryable;
  }
}

/**
 * Convert arbitrary errors into a consistent response shape.
 * @param {unknown} error
 */
export function toErrorResponse(error) {
  if (error instanceof ApiError) {
    const body = {
      errorCode: error.errorCode,
      message: error.message,
      ...error.details
    };

    if (error.fieldErrors.length > 0) {
      body.fieldErrors = error.fieldErrors;
    }

    if (typeof error.retryAfterSeconds === 'number') {
      body.retryAfterSeconds = error.retryAfterSeconds;
    }

    if (typeof error.retryAfterHuman === 'string') {
      body.retryAfterHuman = error.retryAfterHuman;
    }

    if (error.retryable) {
      body.retryable = true;
    }

    return {
      status: error.status,
      body
    };
  }

  return {
    status: 500,
    body: {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    }
  };
}

/**
 * Express error-handling middleware for JSON responses.
 * @param {unknown} error
 * @param {import('express').Request} _request
 * @param {import('express').Response} response
 * @param {import('express').NextFunction} next
 */
export function errorHandler(error, _request, response, next) {
  // Keep the four-argument signature so Express recognizes this as error middleware.
  void next;
  const { status, body } = toErrorResponse(error);
  if (error instanceof ApiError && typeof error.retryAfterSeconds === 'number') {
    response.setHeader('Retry-After', String(error.retryAfterSeconds));
  }
  response.status(status).json(body);
}
