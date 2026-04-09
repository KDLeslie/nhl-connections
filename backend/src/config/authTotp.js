/* Purpose: Centralize TOTP provisioning, verification, and secret-protection defaults. */
import { createHash } from 'node:crypto';

const DEFAULTS = Object.freeze({
  digits: 6,
  issuer: 'NHL Connect',
  periodSeconds: 30,
  secretLengthBytes: 20,
  setupLifetimeMinutes: 10,
  verificationWindowSteps: 1
});

const DEVELOPMENT_FALLBACK_ENCRYPTION_KEY =
  'development-only-auth-totp-encryption-key';

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveEncryptionKeyMaterial() {
  const configured = process.env.AUTH_TOTP_ENCRYPTION_KEY?.trim();
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'AUTH_TOTP_ENCRYPTION_KEY must be configured in production.',
    );
  }

  return DEVELOPMENT_FALLBACK_ENCRYPTION_KEY;
}

/**
 * Return environment-backed TOTP configuration for MFA enrollment and login.
 */
export function getAuthTotpConfig() {
  return Object.freeze({
    digits: parsePositiveInteger(
      process.env.AUTH_TOTP_DIGITS,
      DEFAULTS.digits,
    ),
    encryptionKey: createHash('sha256')
      .update(resolveEncryptionKeyMaterial())
      .digest(),
    issuer: process.env.AUTH_TOTP_ISSUER?.trim() || DEFAULTS.issuer,
    periodSeconds: parsePositiveInteger(
      process.env.AUTH_TOTP_PERIOD_SECONDS,
      DEFAULTS.periodSeconds,
    ),
    secretLengthBytes: parsePositiveInteger(
      process.env.AUTH_TOTP_SECRET_BYTES,
      DEFAULTS.secretLengthBytes,
    ),
    setupLifetimeMinutes: parsePositiveInteger(
      process.env.AUTH_TOTP_SETUP_LIFETIME_MINUTES,
      DEFAULTS.setupLifetimeMinutes,
    ),
    verificationWindowSteps: parsePositiveInteger(
      process.env.AUTH_TOTP_VERIFICATION_WINDOW_STEPS,
      DEFAULTS.verificationWindowSteps,
    ),
  });
}
