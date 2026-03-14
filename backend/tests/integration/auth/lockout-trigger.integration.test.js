/* Purpose: Verify repeated invalid credentials trigger lockout and deny further login attempts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('invalid credentials trigger a 15-minute lockout after the tenth failure', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-lockout-trigger' });
  const server = await startTestServer(app);

  try {
    let response;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      response = await postLogin(server.baseUrl, {
        email: account.email,
        password: 'WrongPassword1'
      });
    }
    const deniedValidAttempt = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const attemptHistory = context.models.authenticationAttemptModel.listByAccountId(account.accountId);

    assert.equal(response.status, 423);
    assert.equal(deniedValidAttempt.status, 423);
    assert.equal(attemptHistory.length, 10);
    assert.equal(attemptHistory.at(-1).lockoutTriggered, true);
  } finally {
    await server.close();
  }
});
