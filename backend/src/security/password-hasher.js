/* Purpose: Hash and verify player passwords using Argon2id with centralized parameters. */
import argon2 from 'argon2';

export const PASSWORD_HASH_CONFIG = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19456,
  parallelism: 1,
  timeCost: 2
});

/**
 * Hash a plaintext password with Argon2id.
 * @param {string} password
 */
export function hashPassword(password) {
  return argon2.hash(password, PASSWORD_HASH_CONFIG);
}

/**
 * Verify a password against a stored Argon2id hash.
 * @param {string} passwordHash
 * @param {string} password
 */
export function verifyPassword(passwordHash, password) {
  return argon2.verify(passwordHash, password, {
    type: argon2.argon2id
  });
}
