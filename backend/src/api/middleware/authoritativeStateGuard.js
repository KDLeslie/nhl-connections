/* Purpose: Reject malformed UC-43 action requests before they reach authoritative mutation logic. */
import { ApiError } from '../error-handler.js';

/**
 * Create the authoritative state guard middleware.
 */
export function createAuthoritativeStateGuard() {
  return (_request, _response, next) => {
    try {
      if (_request.body && typeof _request.body !== 'object') {
        throw new ApiError({
          errorCode: 'invalid_connection_submission',
          message: 'Authoritative actions require a JSON object body.',
          status: 400
        });
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

