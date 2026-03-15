/* Purpose: Read the optional Idempotency-Key header for private-lobby create requests. */

/**
 * Create the idempotency-key middleware for lobby creation.
 */
export function createIdempotencyKeyMiddleware() {
  return {
    attach() {
      return (request, _response, next) => {
        const rawKey = request.headers['idempotency-key'];
        request.idempotencyKey =
          typeof rawKey === 'string' && rawKey.trim().length > 0 ? rawKey.trim() : null;
        next();
      };
    }
  };
}
