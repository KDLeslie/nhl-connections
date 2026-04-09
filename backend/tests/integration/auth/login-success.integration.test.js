/* Purpose: Verify successful login persists the expected active session and reset state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('valid login creates an active registered-user session and clears failure state', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-login-success' });
  context.models.registeredPlayerAccountModel.upsertSecurityState({
    accountId: account.accountId,
    accountStatus: 'active',
    consecutiveFailedCount: 3,
    lockoutUntil: null,
    mfaCodeHash: null,
    mfaEnabled: false,
    mfaTotpLastUsedStep: null,
    mfaTotpSecretCiphertext: null,
    mfaTotpSecretCreatedAt: null,
    mfaTotpSecretIv: null,
    mfaTotpSecretTag: null,
    updatedAt: '2026-03-14T12:00:00.000Z'
  });
  const server = await startTestServer(app);

  try {
    const response = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const session = context.models.authenticatedSessionModel.findById(response.body.sessionId);
    const refreshedAccount = context.models.registeredPlayerAccountModel.findById(account.accountId);

    assert.equal(response.status, 200);
    assert.equal(session.status, 'active');
    assert.equal(session.role, 'registered_user');
    assert.equal(refreshedAccount.consecutiveFailedCount, 0);
  } finally {
    await server.close();
  }
});
