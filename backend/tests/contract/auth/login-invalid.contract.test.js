/* Purpose: Verify invalid-credential responses expose remaining-attempt semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('invalid credentials return 401 with remaining-attempt metadata', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-invalid' });
  const server = await startTestServer(app);

  try {
    const response = await postLogin(server.baseUrl, {
      email: account.email,
      password: 'WrongPassword1'
    });

    assert.equal(response.status, 401);
    assert.equal(response.body.errorCode, 'INVALID_CREDENTIALS');
    assert.equal(response.body.remainingAttemptsBeforeLockout, 9);
  } finally {
    await server.close();
  }
});
