/* Purpose: Provide reusable registration payloads and a fast test hasher for backend suites. */

/**
 * Create a unique-looking registration payload for tests.
 * @param {string} suffix
 * @param {Record<string, unknown>} overrides
 */
export function createRegistrationPayload(suffix = 'player', overrides = {}) {
  return {
    email: `${suffix}@example.com`,
    password: `Strong${suffix.replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'Pass'}1`,
    username: `user_${suffix.replace(/[^a-z0-9]/gi, '_')}`,
    ...overrides
  };
}

/**
 * Create a deterministic non-plaintext hash for non-cryptographic tests.
 * @param {string} password
 */
export function fastHashPassword(password) {
  return Promise.resolve(`argon2id$test$${Buffer.from(password).toString('base64url')}`);
}
