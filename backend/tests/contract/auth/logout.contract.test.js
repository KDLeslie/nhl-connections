/* Purpose: Verify the explicit logout contract terminates the session and returns 204. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, postLogout, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('POST /api/auth/logout terminates the active session with a 204 response', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-logout' });
  const server = await startTestServer(app);

  try {
    const loginResponse = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });
    const logoutResponse = await postLogout(server.baseUrl, loginResponse.body.sessionId);
    const session = context.models.authenticatedSessionModel.findById(loginResponse.body.sessionId);

    assert.equal(logoutResponse.status, 204);
    assert.equal(session.status, 'terminated');
    assert.equal(session.terminationReason, 'explicit_logout');
    assert.equal(session.rememberMeTokenHash, null);
  } finally {
    await server.close();
  }
});
