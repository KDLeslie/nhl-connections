/* Purpose: Verify RFC-compatible TOTP helpers, secret sealing, and config parsing for MFA enrollment. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getAuthTotpConfig } from '../../src/config/authTotp.js';
import {
  createTotpProvisioningUri,
  decodeBase32,
  encodeBase32,
  generateTotpCode,
  getTotpTimeStep,
  verifyTotpCode
} from '../../src/security/totp.js';
import { createTotpSecretSealer } from '../../src/security/totpSecretSealer.js';

test('auth TOTP config supports development defaults, overrides, and production enforcement', () => {
  const previousEnvironment = { ...process.env };

  try {
    delete process.env.AUTH_TOTP_ENCRYPTION_KEY;
    delete process.env.AUTH_TOTP_ISSUER;
    delete process.env.AUTH_TOTP_PERIOD_SECONDS;
    delete process.env.AUTH_TOTP_SETUP_LIFETIME_MINUTES;
    delete process.env.AUTH_TOTP_SECRET_BYTES;
    delete process.env.AUTH_TOTP_VERIFICATION_WINDOW_STEPS;
    process.env.NODE_ENV = 'test';

    const defaults = getAuthTotpConfig();
    assert.equal(defaults.issuer, 'NHL Connect');
    assert.equal(defaults.periodSeconds, 30);
    assert.equal(defaults.secretLengthBytes, 20);
    assert.equal(defaults.setupLifetimeMinutes, 10);
    assert.equal(defaults.verificationWindowSteps, 1);

    process.env.AUTH_TOTP_ENCRYPTION_KEY = 'configured-key';
    process.env.AUTH_TOTP_ISSUER = 'Custom Issuer';
    process.env.AUTH_TOTP_PERIOD_SECONDS = '45';
    process.env.AUTH_TOTP_SETUP_LIFETIME_MINUTES = '12';
    process.env.AUTH_TOTP_SECRET_BYTES = '32';
    process.env.AUTH_TOTP_VERIFICATION_WINDOW_STEPS = '2';

    const overrides = getAuthTotpConfig();
    assert.equal(overrides.issuer, 'Custom Issuer');
    assert.equal(overrides.periodSeconds, 45);
    assert.equal(overrides.secretLengthBytes, 32);
    assert.equal(overrides.setupLifetimeMinutes, 12);
    assert.equal(overrides.verificationWindowSteps, 2);

    delete process.env.AUTH_TOTP_ENCRYPTION_KEY;
    process.env.NODE_ENV = 'production';
    assert.throws(() => getAuthTotpConfig(), /AUTH_TOTP_ENCRYPTION_KEY/u);
  } finally {
    process.env = previousEnvironment;
  }
});

test('TOTP helpers round-trip Base32 secrets, match RFC vectors, and detect replay', () => {
  const secretBytes = Buffer.from('12345678901234567890', 'utf8');
  const base32Secret = encodeBase32(secretBytes);

  assert.equal(base32Secret, 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
  assert.deepEqual(decodeBase32(base32Secret), secretBytes);

  assert.equal(
    generateTotpCode({
      date: new Date('1970-01-01T00:00:59.000Z'),
      digits: 8,
      secret: base32Secret
    }),
    '94287082'
  );

  const currentDate = new Date('2026-04-09T18:00:00.000Z');
  const currentCode = generateTotpCode({
    date: currentDate,
    secret: base32Secret
  });
  assert.equal(
    verifyTotpCode({
      code: currentCode,
      date: currentDate,
      secret: base32Secret
    }).isValid,
    true
  );
  assert.equal(
    verifyTotpCode({
      code: currentCode,
      date: currentDate,
      lastUsedTimeStep: Math.floor(currentDate.getTime() / 1000 / 30),
      secret: base32Secret
    }).reason,
    'reused'
  );
  assert.equal(
    verifyTotpCode({
      code: '000000',
      date: currentDate,
      secret: base32Secret
    }).reason,
    'invalid'
  );

  assert.equal(
    createTotpProvisioningUri({
      accountName: 'player@example.com',
      issuer: 'NHL Connect',
      secret: base32Secret
    }),
    'otpauth://totp/NHL%20Connect%3Aplayer%40example.com?algorithm=SHA1&digits=6&issuer=NHL+Connect&period=30&secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
  );
});

test('TOTP helpers reject invalid Base32 input and skip negative time steps safely', () => {
  assert.throws(() => decodeBase32('NOT-VALID-BASE32!'), /Invalid Base32 secret supplied/u);
  assert.equal(encodeBase32(Buffer.from([0xff])), '74');
  assert.deepEqual(decodeBase32('74======'), Buffer.from([0xff]));

  const base32Secret = encodeBase32(Buffer.from('12345678901234567890', 'utf8'));
  const earlyDate = new Date('1970-01-01T00:00:05.000Z');
  const earlyCode = generateTotpCode({
    date: earlyDate,
    secret: base32Secret
  });

  assert.equal(
    getTotpTimeStep({
      date: earlyDate
    }),
    0
  );
  assert.deepEqual(
    verifyTotpCode({
      code: earlyCode,
      date: earlyDate,
      secret: base32Secret,
      verificationWindowSteps: 1
    }),
    {
      isValid: true,
      matchedTimeStep: 0,
      reason: 'valid'
    }
  );
  assert.equal(
    verifyTotpCode({
      code: '12345',
      date: earlyDate,
      secret: base32Secret
    }).reason,
    'invalid'
  );
});

test('TOTP secret sealing keeps shared secrets recoverable without storing plaintext', () => {
  const sealer = createTotpSecretSealer({
    encryptionKey: getAuthTotpConfig().encryptionKey
  });
  const sealed = sealer.sealSecret('JBSWY3DPEHPK3PXP');

  assert.notEqual(sealed.secretCiphertext, 'JBSWY3DPEHPK3PXP');
  assert.equal(
    sealer.unsealSecret(sealed),
    'JBSWY3DPEHPK3PXP'
  );
});
