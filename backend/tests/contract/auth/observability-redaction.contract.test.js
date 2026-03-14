/* Purpose: Verify auth observability events expose expected types without leaking secrets. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, postMfaVerify, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('auth observability logs capture event types while redacting secrets', async () => {
  const profileLoadModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId,
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, {
    mfaEnabled: true,
    suffix: 'contract-observability'
  });
  profileLoadModeByAccountId[account.accountId] = 'missing_progress';
  const server = await startTestServer(app);

  try {
    await postLogin(server.baseUrl, {
      email: account.email,
      password: 'WrongPassword1'
    });

    const mfaLogin = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    await postMfaVerify(server.baseUrl, {
      mfaChallengeId: mfaLogin.body.mfaChallengeId,
      oneTimeCode: 'bad-code'
    });
    const retryLogin = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    await postMfaVerify(server.baseUrl, {
      mfaChallengeId: retryLogin.body.mfaChallengeId,
      oneTimeCode: account.mfaCode
    });

    const events = context.auth.logger.listEvents();
    const eventTypes = events.map((event) => event.eventType);
    const serializedEvents = JSON.stringify(events);

    assert.ok(eventTypes.includes('login_failed'));
    assert.ok(eventTypes.includes('mfa_failed'));
    assert.ok(eventTypes.includes('profile_load_partial'));
    assert.equal(serializedEvents.includes(account.password), false);
    assert.equal(serializedEvents.includes(account.mfaCode), false);
  } finally {
    await server.close();
  }
});
