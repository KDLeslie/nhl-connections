/* Purpose: Seal and unseal TOTP secrets so the verifier does not store them as plaintext in SQLite. */
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';

const CIPHER_NAME = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12;

/**
 * Create symmetric helpers for sealing shared TOTP secrets at rest.
 * @param {{ encryptionKey: Buffer }} options
 */
export function createTotpSecretSealer({ encryptionKey }) {
  return {
    sealSecret(secret) {
      const iv = randomBytes(IV_LENGTH_BYTES);
      const cipher = createCipheriv(CIPHER_NAME, encryptionKey, iv);
      const ciphertext = Buffer.concat([
        cipher.update(secret, 'utf8'),
        cipher.final(),
      ]);

      return {
        secretCiphertext: ciphertext.toString('base64url'),
        secretIv: iv.toString('base64url'),
        secretTag: cipher.getAuthTag().toString('base64url'),
      };
    },
    unsealSecret({
      secretCiphertext,
      secretIv,
      secretTag,
    }) {
      const decipher = createDecipheriv(
        CIPHER_NAME,
        encryptionKey,
        Buffer.from(secretIv, 'base64url'),
      );
      decipher.setAuthTag(Buffer.from(secretTag, 'base64url'));
      return Buffer.concat([
        decipher.update(Buffer.from(secretCiphertext, 'base64url')),
        decipher.final(),
      ]).toString('utf8');
    },
  };
}
