/* Purpose: Hash and verify MFA one-time codes using SHA256. */
import { createHash } from 'node:crypto';

/**
 * Hash a plaintext MFA code with SHA256.
 * @param {string} mfaCode
 */
export function hashMfaCode(mfaCode) {
  return createHash('sha256').update(mfaCode).digest('hex');
}

/**
 * Verify an MFA code against a stored SHA256 hash.
 * @param {string} codeHash
 * @param {string} mfaCode
 */
export function verifyMfaCode(codeHash, mfaCode) {
  const computed = hashMfaCode(mfaCode);
  return codeHash === computed;
}
