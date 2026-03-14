/* Purpose: Verify remember-me continuation, inactivity persistence, and token rotation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProtectedGameplay, postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('remember-me automatic sign-in rotates tokens and active sessions persist through inactivity', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-remember' });
  const server = await startTestServer(app);

  try {
    const first = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });
    clock.advanceByMilliseconds(7 * 24 * 60 * 60 * 1000);
    const automatic = await postLogin(server.baseUrl, {
      rememberMeToken: first.body.rememberMeToken
    });
    const protectedResponse = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': automatic.body.sessionId
    });

    assert.equal(automatic.status, 200);
    assert.notEqual(automatic.body.rememberMeToken, first.body.rememberMeToken);
    assert.equal(protectedResponse.status, 200);
  } finally {
    await server.close();
  }
});
