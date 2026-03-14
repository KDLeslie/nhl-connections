/* Purpose: Verify login recovers once the lockout window expires. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('login succeeds again after the lockout window has elapsed', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'integration-lockout-recovery' });
  const server = await startTestServer(app);

  try {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await postLogin(server.baseUrl, {
        email: account.email,
        password: 'WrongPassword1'
      });
    }
    clock.advanceByMilliseconds(15 * 60 * 1000 + 1000);
    const recovered = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.role, 'registered_user');
  } finally {
    await server.close();
  }
});
