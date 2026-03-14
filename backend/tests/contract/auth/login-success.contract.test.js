/* Purpose: Verify the documented success and remember-me contract for secure login. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('POST /api/auth/login returns the documented success payload and remember-me token', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-login-success' });
  const server = await startTestServer(app);

  try {
    const response = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.accountId, account.accountId);
    assert.equal(response.body.role, 'registered_user');
    assert.equal(response.body.sessionStatus, 'active');
    assert.equal(response.body.previousSessionTerminated, false);
    assert.equal(typeof response.body.sessionId, 'string');
    assert.equal(typeof response.body.rememberMeToken, 'string');
  } finally {
    await server.close();
  }
});

test('POST /api/auth/login rotates remember-me tokens on automatic sign-in', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-login-remember' });
  const server = await startTestServer(app);

  try {
    const first = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });
    const automatic = await postLogin(server.baseUrl, {
      rememberMeToken: first.body.rememberMeToken
    });

    assert.equal(automatic.status, 200);
    assert.equal(automatic.body.sessionId, first.body.sessionId);
    assert.notEqual(automatic.body.rememberMeToken, first.body.rememberMeToken);
  } finally {
    await server.close();
  }
});
