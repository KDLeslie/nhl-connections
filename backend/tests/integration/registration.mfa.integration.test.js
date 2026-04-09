/* Purpose: Verify optional registration MFA provisions a real TOTP secret and uses it during login. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postLogin,
  postMfaSetup,
  postMfaVerify,
  postRegistration,
  startTestServer
} from '../helpers/http.js';
import { generateTotpCode } from '../../src/security/totp.js';
import { createTestApp } from '../helpers/test-app.js';

test('registration with MFA enabled provisions TOTP and requires authenticator verification on login', async () => {
  const now = new Date('2026-04-09T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => now
  });
  const server = await startTestServer(app);

  try {
    const setupResponse = await postMfaSetup(server.baseUrl, {
      email: 'totp-player@example.com',
      username: 'totp_player'
    });
    assert.equal(setupResponse.body.accountName, 'totp_player');
    const registrationCode = generateTotpCode({
      date: now,
      secret: setupResponse.body.manualEntryKey
    });
    const registrationResponse = await postRegistration(server.baseUrl, {
      email: 'totp-player@example.com',
      mfaCode: registrationCode,
      mfaEnabled: true,
      mfaSetupId: setupResponse.body.setupId,
      password: 'StrongPass1',
      username: 'totp_player'
    });
    const account = context.models.registeredPlayerAccountModel.findById(
      registrationResponse.body.accountId
    );

    assert.equal(registrationResponse.status, 201);
    assert.equal(account.mfaEnabled, true);
    assert.equal(typeof account.mfaTotpSecretCiphertext, 'string');
    assert.equal(account.mfaCodeHash, null);

    const loginResponse = await postLogin(server.baseUrl, {
      email: 'totp-player@example.com',
      password: 'StrongPass1'
    });
    const loginCode = generateTotpCode({
      date: now,
      secret: setupResponse.body.manualEntryKey
    });
    const verifyResponse = await postMfaVerify(server.baseUrl, {
      mfaChallengeId: loginResponse.body.mfaChallengeId,
      oneTimeCode: loginCode
    });

    assert.equal(loginResponse.status, 202);
    assert.equal(loginResponse.body.mfaMethod, 'totp');
    assert.equal(verifyResponse.status, 200);
    assert.equal(verifyResponse.body.sessionStatus, 'active');
  } finally {
    await server.close();
  }
});
