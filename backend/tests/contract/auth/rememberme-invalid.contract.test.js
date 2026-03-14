/* Purpose: Verify invalid remember-me tokens require credential re-authentication. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, postLogout, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('invalid remember-me tokens return a deterministic re-authentication contract', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  await seedRegisteredAccount(context, { suffix: 'contract-invalid-remember' });
  const server = await startTestServer(app);

  try {
    const response = await postLogin(server.baseUrl, {
      rememberMeToken: 'invalid-token'
    });

    assert.equal(response.status, 401);
    assert.equal(response.body.errorCode, 'REMEMBER_ME_REAUTH_REQUIRED');
  } finally {
    await server.close();
  }
});

test('logout invalidates remember-me tokens for subsequent automatic sign-in attempts', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-logout-remember' });
  const server = await startTestServer(app);

  try {
    const loginResponse = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });
    await postLogout(server.baseUrl, loginResponse.body.sessionId);
    const automatic = await postLogin(server.baseUrl, {
      rememberMeToken: loginResponse.body.rememberMeToken
    });

    assert.equal(automatic.status, 401);
    assert.equal(automatic.body.errorCode, 'REMEMBER_ME_REAUTH_REQUIRED');
  } finally {
    await server.close();
  }
});
