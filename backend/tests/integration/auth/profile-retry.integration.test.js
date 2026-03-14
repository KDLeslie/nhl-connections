/* Purpose: Verify profile-retrieval denial becomes login-success once the profile data is restored. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('login can be retried successfully after profile data is restored', async () => {
  const profileLoadModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId,
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-profile-retry' });
  profileLoadModeByAccountId[account.accountId] = 'failed';
  const server = await startTestServer(app);

  try {
    const denied = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    profileLoadModeByAccountId[account.accountId] = 'complete';
    const recovered = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });

    assert.equal(denied.status, 503);
    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.sessionStatus, 'active');
  } finally {
    await server.close();
  }
});
