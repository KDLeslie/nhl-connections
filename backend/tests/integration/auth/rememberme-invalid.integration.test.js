/* Purpose: Verify expired remember-me tokens fall back to credential re-authentication. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('expired remember-me tokens are rejected and require credentials again', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-expired-remember' });
  const server = await startTestServer(app);

  try {
    const loginResponse = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });
    clock.advanceByMilliseconds(31 * 24 * 60 * 60 * 1000);

    const automatic = await postLogin(server.baseUrl, {
      rememberMeToken: loginResponse.body.rememberMeToken
    });

    assert.equal(automatic.status, 401);
    assert.equal(automatic.body.errorCode, 'REMEMBER_ME_REAUTH_REQUIRED');
  } finally {
    await server.close();
  }
});
