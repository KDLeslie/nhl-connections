/* Purpose: Verify profile-unavailable responses include completeness-group semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('profile-unavailable responses include required field groups and retry guidance', async () => {
  const profileLoadModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId,
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'contract-profile-partial' });
  profileLoadModeByAccountId[account.accountId] = 'missing_progress';
  const server = await startTestServer(app);

  try {
    const response = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'PROFILE_UNAVAILABLE');
    assert.equal(response.body.retryable, true);
    assert.equal(response.body.retryCondition, 'requires_full_profile_availability');
    assert.deepEqual(response.body.requiredFieldGroups, {
      elo: true,
      identity: true,
      progress: false
    });
    assert.deepEqual(response.body.missingRequiredGroups, ['progress']);
  } finally {
    await server.close();
  }
});
