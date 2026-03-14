/* Purpose: Verify the MFA-required and MFA-verification contract, including retry and challenge expiry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLogin, postMfaVerify, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('MFA-enabled accounts return 202 and complete login after a valid one-time code', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, {
    mfaEnabled: true,
    suffix: 'contract-mfa-success'
  });
  const server = await startTestServer(app);

  try {
    const loginResponse = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const verifyResponse = await postMfaVerify(server.baseUrl, {
      mfaChallengeId: loginResponse.body.mfaChallengeId,
      oneTimeCode: account.mfaCode
    });

    assert.equal(loginResponse.status, 202);
    assert.equal(loginResponse.body.mfaRequired, true);
    assert.equal(verifyResponse.status, 200);
    assert.equal(verifyResponse.body.role, 'registered_user');
  } finally {
    await server.close();
  }
});

test('invalid MFA codes remain retryable until the challenge limit is reached', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, {
    mfaEnabled: true,
    suffix: 'contract-mfa-invalid'
  });
  const server = await startTestServer(app);

  try {
    const loginResponse = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const invalid = await postMfaVerify(server.baseUrl, {
        mfaChallengeId: loginResponse.body.mfaChallengeId,
        oneTimeCode: '000000'
      });

      assert.equal(invalid.status, 401);
      assert.equal(invalid.body.errorCode, 'MFA_INVALID_CODE');
      assert.equal(invalid.body.retryable, true);
      assert.equal(invalid.body.challengeStatus, 'pending');
    }

    const expired = await postMfaVerify(server.baseUrl, {
      mfaChallengeId: loginResponse.body.mfaChallengeId,
      oneTimeCode: '000000'
    });
    assert.equal(expired.status, 410);
    assert.equal(expired.body.errorCode, 'MFA_CHALLENGE_EXPIRED');
  } finally {
    await server.close();
  }
});
