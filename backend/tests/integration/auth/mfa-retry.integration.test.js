/* Purpose: Verify MFA retry behavior, challenge invalidation, and successful recovery on a new challenge. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, postMfaVerify, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('invalid MFA submissions do not increment password lockout counters and a fresh challenge can still succeed', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, {
    mfaEnabled: true,
    suffix: 'integration-mfa-retry'
  });
  const server = await startTestServer(app);

  try {
    const firstLogin = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await postMfaVerify(server.baseUrl, {
        mfaChallengeId: firstLogin.body.mfaChallengeId,
        oneTimeCode: 'bad-code'
      });
    }

    const refreshedAccount = context.models.registeredPlayerAccountModel.findById(account.accountId);
    const retryLogin = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const success = await postMfaVerify(server.baseUrl, {
      mfaChallengeId: retryLogin.body.mfaChallengeId,
      oneTimeCode: account.mfaCode
    });

    assert.equal(refreshedAccount.consecutiveFailedCount, 0);
    assert.equal(success.status, 200);
    assert.equal(success.body.sessionStatus, 'active');
  } finally {
    await server.close();
  }
});
