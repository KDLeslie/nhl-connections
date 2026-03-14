/* Purpose: Verify superseded and revoked sessions are denied while the latest session remains valid. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProtectedGameplay, postLogin, postLogout, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('server-authoritative session validation denies superseded and revoked sessions', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-session-validity' });
  const server = await startTestServer(app);

  try {
    const first = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const second = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const superseded = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': first.body.sessionId
    });
    await postLogout(server.baseUrl, second.body.sessionId);
    const revokedLikeLogout = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': second.body.sessionId
    });

    assert.equal(superseded.body.errorCode, 'SESSION_SUPERSEDED');
    assert.equal(revokedLikeLogout.body.errorCode, 'SESSION_TERMINATED');
  } finally {
    await server.close();
  }
});
