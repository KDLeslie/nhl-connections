/* Purpose: Validate raw registration input and derive canonical identity fields for the flow. */
import { createHash } from 'node:crypto';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const LETTER_PATTERN = /[A-Za-z]/u;
const NUMBER_PATTERN = /\d/u;

/**
 * Normalize request input before validation and persistence checks.
 * @param {Record<string, unknown>} payload
 */
export function normalizeRegistrationInput(payload = {}) {
  const username = typeof payload.username === 'string' ? payload.username.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const mfaEnabled = payload.mfaEnabled === true;
  const mfaCode = typeof payload.mfaCode === 'string' ? payload.mfaCode.trim() : '';
  const mfaSetupId =
    typeof payload.mfaSetupId === 'string' ? payload.mfaSetupId.trim() : '';

  return {
    username,
    email,
    emailCanonical: email.toLowerCase(),
    password,
    mfaCode,
    mfaSetupId,
    mfaEnabled
  };
}

/**
 * Build the feature-defined idempotency fingerprint.
 * @param {{ username: string, emailCanonical: string, password: string }} input
 */
export function buildIdempotencyFingerprint(input) {
  return createHash('sha256')
    .update(`${input.username}\u0000${input.emailCanonical}\u0000${input.password}`)
    .digest('hex');
}

/**
 * Validate request completeness and format rules that do not need database state.
 * @param {Record<string, unknown>} payload
 */
export function validateRegistrationInput(payload = {}) {
  const input = normalizeRegistrationInput(payload);
  const fieldErrors = [];

  if (!input.username) {
    fieldErrors.push({
      field: 'username',
      message: 'Username is required.',
      reason: 'missing_required_field'
    });
  }

  if (!input.email) {
    fieldErrors.push({
      field: 'email',
      message: 'Email is required.',
      reason: 'missing_required_field'
    });
  } else if (!EMAIL_PATTERN.test(input.email)) {
    fieldErrors.push({
      field: 'email',
      message: 'Email must use a valid format.',
      reason: 'invalid_format'
    });
  }

  if (!input.password) {
    fieldErrors.push({
      field: 'password',
      message: 'Password is required.',
      reason: 'missing_required_field'
    });
  } else if (
    input.password.length < 8 ||
    !LETTER_PATTERN.test(input.password) ||
    !NUMBER_PATTERN.test(input.password)
  ) {
    fieldErrors.push({
      field: 'password',
      message: 'Password must be at least 8 characters and include letters and numbers.',
      reason: 'password_policy_violation'
    });
  }

  if (input.mfaEnabled) {
    if (!input.mfaSetupId) {
      fieldErrors.push({
        field: 'mfaSetupId',
        message: 'Scan or provision your authenticator app before enabling MFA.',
        reason: 'missing_required_field'
      });
    }

    if (!input.mfaCode) {
      fieldErrors.push({
        field: 'mfaCode',
        message: 'Enter the current authenticator code to confirm MFA setup.',
        reason: 'missing_required_field'
      });
    } else if (!/^\d{6}$/u.test(input.mfaCode)) {
      fieldErrors.push({
        field: 'mfaCode',
        message: 'Authenticator codes must be exactly 6 digits.',
        reason: 'invalid_format'
      });
    }
  }

  return {
    fieldErrors,
    fingerprint: buildIdempotencyFingerprint(input),
    input,
    isValid: fieldErrors.length === 0
  };
}
