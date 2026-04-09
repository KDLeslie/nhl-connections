/* Purpose: Verify lockout, MFA, replacement, and profile-denial events are emitted without secrets. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { generateTotpCode } from '../../../src/security/totp.js';
import { postLogin, postMfaVerify, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../../helpers/auth-fixtures.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('auth event emission covers security flows and redacts sensitive values', async () => {
  const profileLoadModeByAccountId = {};
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: clock.now,
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId,
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, {
    mfaEnabled: true,
    suffix: 'integration-observability'
  });
  profileLoadModeByAccountId[account.accountId] = 'missing_progress';
  const server = await startTestServer(app);

  try {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await postLogin(server.baseUrl, {
        email: account.email,
        password: 'WrongPassword1'
      });
    }
    context.models.registeredPlayerAccountModel.upsertSecurityState({
      accountId: account.accountId,
      accountStatus: 'active',
      consecutiveFailedCount: 0,
      lockoutUntil: null,
      mfaCodeHash:
        context.models.registeredPlayerAccountModel.findById(account.accountId).mfaCodeHash,
      mfaEnabled: true,
      mfaTotpLastUsedStep: null,
      mfaTotpSecretCiphertext:
        context.models.registeredPlayerAccountModel.findById(account.accountId)
          .mfaTotpSecretCiphertext,
      mfaTotpSecretCreatedAt:
        context.models.registeredPlayerAccountModel.findById(account.accountId)
          .mfaTotpSecretCreatedAt,
      mfaTotpSecretIv:
        context.models.registeredPlayerAccountModel.findById(account.accountId)
          .mfaTotpSecretIv,
      mfaTotpSecretTag:
        context.models.registeredPlayerAccountModel.findById(account.accountId)
          .mfaTotpSecretTag,
      updatedAt: '2026-03-14T12:20:00.000Z'
    });
    const mfaLogin = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    await postMfaVerify(server.baseUrl, {
      mfaChallengeId: mfaLogin.body.mfaChallengeId,
      oneTimeCode: 'bad-code'
    });
    await postMfaVerify(server.baseUrl, {
      mfaChallengeId: mfaLogin.body.mfaChallengeId,
      oneTimeCode: generateTotpCode({
        date: clock.now(),
        secret: account.mfaSecret
      })
    });
    profileLoadModeByAccountId[account.accountId] = 'complete';
    clock.advanceByMilliseconds(30_000);

    const replacementLogin = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    await postMfaVerify(server.baseUrl, {
      mfaChallengeId: replacementLogin.body.mfaChallengeId,
      oneTimeCode: generateTotpCode({
        date: clock.now(),
        secret: account.mfaSecret
      })
    });
    clock.advanceByMilliseconds(30_000);
    const replacementFollowUp = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    await postMfaVerify(server.baseUrl, {
      mfaChallengeId: replacementFollowUp.body.mfaChallengeId,
      oneTimeCode: generateTotpCode({
        date: clock.now(),
        secret: account.mfaSecret
      })
    });

    const serialized = JSON.stringify(context.auth.logger.listEvents());
    assert.equal(serialized.includes(account.password), false);
    assert.equal(serialized.includes(account.mfaCode), false);
    assert.ok(serialized.includes('lockout_triggered'));
    assert.ok(serialized.includes('mfa_failed'));
    assert.ok(serialized.includes('session_replaced'));
    assert.ok(serialized.includes('profile_load_partial'));
  } finally {
    await server.close();
  }
});
