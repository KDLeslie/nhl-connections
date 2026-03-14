/* Purpose: Verify second-device logins replace the prior active session and expose guidance fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProtectedGameplay, postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('a second successful login replaces the previous session and invalidates its gameplay access', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-concurrent' });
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
    const oldSession = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': first.body.sessionId
    });
    const newSession = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': second.body.sessionId
    });

    assert.equal(second.status, 200);
    assert.equal(second.body.previousSessionTerminated, true);
    assert.equal(second.body.reasonCode, 'concurrent_session_replaced');
    assert.equal(typeof second.body.displacedSessionAt, 'string');
    assert.equal(second.body.recommendedNextAction, 're_authenticate_displaced_device');
    assert.equal(second.body.supportReference, 'AUTH-SESSION-REPLACED');
    assert.equal(oldSession.body.errorCode, 'SESSION_SUPERSEDED');
    assert.equal(newSession.status, 200);
  } finally {
    await server.close();
  }
});
