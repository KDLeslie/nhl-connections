/* Purpose: Verify account lockout responses expose the documented locked-account payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('accounts return 423 with lockout timing once the threshold is reached', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-lockout' });
  const server = await startTestServer(app);

  try {
    let response;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      response = await postLogin(server.baseUrl, {
        email: account.email,
        password: 'WrongPassword1'
      });
    }

    assert.equal(response.status, 423);
    assert.equal(response.body.errorCode, 'ACCOUNT_LOCKED');
    assert.equal(response.body.lockoutRemainingSeconds, 900);
  } finally {
    await server.close();
  }
});
