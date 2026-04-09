/* Purpose: Verify registration normalization, validation, and fingerprint derivation branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildIdempotencyFingerprint,
  normalizeRegistrationInput,
  validateRegistrationInput
} from '../../src/validation/registration-validator.js';

test('normalizeRegistrationInput trims values and canonicalizes email', () => {
  assert.deepEqual(
    normalizeRegistrationInput({
      email: ' Player@Example.com ',
      password: 'StrongPass1',
      username: ' demo '
    }),
    {
      email: 'Player@Example.com',
      emailCanonical: 'player@example.com',
      mfaCode: '',
      mfaSetupId: '',
      mfaEnabled: false,
      password: 'StrongPass1',
      username: 'demo'
    }
  );
});

test('validateRegistrationInput reports missing and invalid fields', () => {
  const result = validateRegistrationInput({
    email: 'bad-email',
    password: 'short',
    username: ''
  });

  assert.equal(result.isValid, false);
  assert.deepEqual(
    result.fieldErrors.map((fieldError) => fieldError.reason),
    ['missing_required_field', 'invalid_format', 'password_policy_violation']
  );
});

test('validateRegistrationInput accepts valid input and fingerprints case-insensitive email', () => {
  const first = validateRegistrationInput({
    email: 'Player@Example.com',
    password: 'StrongPass1',
    username: 'demo'
  });
  const secondFingerprint = buildIdempotencyFingerprint({
    emailCanonical: 'player@example.com',
    password: 'StrongPass1',
    username: 'demo'
  });

  assert.equal(first.isValid, true);
  assert.equal(first.fieldErrors.length, 0);
  assert.equal(first.fingerprint, secondFingerprint);
});
