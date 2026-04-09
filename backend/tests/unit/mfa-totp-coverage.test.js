/* Purpose: Close remaining auth/TOTP coverage gaps across setup, controller, migrations, and MFA challenge creation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthController } from '../../src/api/auth/controller.js';
import { validateMfaSetupRequest } from '../../src/api/auth/schemas.js';
import { getAuthTotpConfig } from '../../src/config/authTotp.js';
import { runMigrations, createSqliteConnection } from '../../src/db/sqlite.js';
import { createMfaTotpSetupModel } from '../../src/models/auth/MfaTotpSetup.js';
import { ApiError } from '../../src/api/error-handler.js';
import { generateBase32Secret, generateTotpCode } from '../../src/security/totp.js';
import { createTotpSecretSealer } from '../../src/security/totpSecretSealer.js';
import { createLoginService } from '../../src/services/auth/LoginService.js';
import { createMfaTotpSetupService } from '../../src/services/auth/MfaTotpSetupService.js';
import { createMfaVerificationService } from '../../src/services/auth/MfaVerificationService.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';

async function finishResponse(response, callback) {
  await new Promise((resolve, reject) => {
    response.on('finish', resolve);
    response.on('error', reject);
    callback();
  });
}

test('MFA setup schema trims labels and tolerates non-object payloads', () => {
  assert.deepEqual(validateMfaSetupRequest(null), {
    input: {
      email: '',
      username: ''
    },
    isValid: true
  });
  assert.deepEqual(
    validateMfaSetupRequest({
      email: '  player@example.com  ',
      username: '  player_one  '
    }),
    {
      input: {
        email: 'player@example.com',
        username: 'player_one'
      },
      isValid: true
    }
  );
});

test('auth controller returns MFA setup payloads and forwards setup failures', async () => {
  const nextErrors = [];
  const loginService = {
    async login() {
      throw new Error('unused');
    },
    async loginWithRememberMeToken() {
      throw new Error('unused');
    },
    logout() {}
  };
  const controller = createAuthController({
    loginService,
    mfaTotpSetupService: {
      async createSetup() {
        return {
          accountName: 'player_one',
          expiresAt: '2026-04-09T18:10:00.000Z',
          issuer: 'NHL Connect',
          manualEntryKey: 'JBSWY3DPEHPK3PXP',
          mfaMethod: 'totp',
          periodSeconds: 30,
          provisioningUri: 'otpauth://totp/NHL%20Connect%3Aplayer_one?secret=JBSWY3DPEHPK3PXP',
          qrCodeSvg: '<svg />',
          setupId: 'setup-1'
        };
      }
    },
    mfaVerificationService: {
      async verifyChallenge() {
        throw new Error('unused');
      }
    }
  });

  const response = createMockResponse();
  await finishResponse(response, () => {
    void controller.createMfaSetup(
      createMockRequest({
        body: {
          email: 'player@example.com',
          username: 'player_one'
        },
        method: 'POST',
        url: '/api/auth/mfa/setup'
      }),
      response,
      (error) => nextErrors.push(error)
    );
  });
  assert.equal(response.statusCode, 201);
  assert.equal(response._getJSONData().accountName, 'player_one');
  assert.deepEqual(nextErrors, []);

  const failure = new Error('setup failed');
  const failingController = createAuthController({
    loginService,
    mfaTotpSetupService: {
      async createSetup() {
        throw failure;
      }
    },
    mfaVerificationService: {
      async verifyChallenge() {
        throw new Error('unused');
      }
    }
  });

  await failingController.createMfaSetup(
    createMockRequest({
      body: {
        username: 'player_one'
      },
      method: 'POST',
      url: '/api/auth/mfa/setup'
    }),
    createMockResponse(),
    (error) => nextErrors.push(error)
  );
  assert.equal(nextErrors.at(-1), failure);
});

test('MFA setup model and service cover missing rows, username labels, and default QR fallback', async () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });

  try {
    const model = createMfaTotpSetupModel({ db });
    assert.equal(model.findById('missing-setup'), null);

    const created = model.create({
      createdAt: '2026-04-09T18:00:00.000Z',
      expiresAt: '2026-04-09T18:10:00.000Z',
      secretCiphertext: 'ciphertext',
      secretIv: 'iv',
      secretTag: 'tag',
      setupId: 'setup-model',
      status: 'pending'
    });
    assert.equal(created.status, 'pending');
    assert.equal(model.updateStatus({ setupId: 'setup-model', status: 'consumed' }).status, 'consumed');

    const totpConfig = getAuthTotpConfig();
    const service = createMfaTotpSetupService({
      clock: {
        now: () => new Date('2026-04-09T18:00:00.000Z')
      },
      mfaTotpSetupModel: model,
      totpConfig,
      totpSecretSealer: createTotpSecretSealer({
        encryptionKey: totpConfig.encryptionKey
      })
    });

    const usernameSetup = await service.createSetup({
      email: 'player@example.com',
      username: 'player_one'
    });
    assert.equal(usernameSetup.accountName, 'player_one');
    assert.equal(usernameSetup.qrCodeSvg, null);

    const emailOnlySetup = await service.createSetup({
      email: 'player@example.com'
    });
    assert.equal(emailOnlySetup.accountName, 'player@example.com');

    const fallbackSetup = await service.createSetup();
    assert.equal(fallbackSetup.accountName, 'new-account');
  } finally {
    db.close();
  }
});

test('login service reports TOTP and legacy MFA challenge methods', async () => {
  const createCalls = [];
  const loginService = createLoginService({
    authenticatedSessionModel: {
      clearRememberTokensForAccount() {},
      create() {
        throw new Error('not reached');
      },
      findById() {
        return null;
      },
      findByRememberMeTokenHash() {
        return null;
      },
      update() {
        throw new Error('not reached');
      }
    },
    clock: {
      now: () => new Date('2026-04-09T18:00:00.000Z')
    },
    lockoutPolicyService: {
      clearFailures() {},
      getLockoutRemainingSeconds() {
        return 0;
      },
      isLocked() {
        return false;
      },
      recordInvalidCredentials() {
        throw new Error('not reached');
      }
    },
    logger: {
      record() {}
    },
    mfaChallengeModel: {
      create(challenge) {
        createCalls.push(challenge);
        return {
          challengeId: `challenge-${createCalls.length}`
        };
      }
    },
    policy: {
      lockoutDurationMinutes: 15,
      mfaChallengeLifetimeMinutes: 10,
      rememberMeLifetimeDays: 30
    },
    profileCompletenessService: {
      loadProfile() {
        return {
          status: 'complete'
        };
      }
    },
    registeredPlayerAccountModel: {
      findByEmailCanonical(emailCanonical) {
        if (emailCanonical === 'totp@example.com') {
          return {
            accountId: 'account-totp',
            mfaEnabled: true,
            mfaTotpSecretCiphertext: 'ciphertext',
            passwordHash: 'password',
            username: 'totp-user'
          };
        }

        if (emailCanonical === 'missing-mfa-artifact@example.com') {
          return {
            accountId: 'account-missing-mfa-artifact',
            mfaCodeHash: null,
            mfaEnabled: true,
            mfaTotpSecretCiphertext: null,
            passwordHash: 'password',
            username: 'missing-artifact-user'
          };
        }

        return {
          accountId: 'account-legacy',
          mfaCodeHash: 'legacy-code-hash',
          mfaEnabled: true,
          mfaTotpSecretCiphertext: null,
          passwordHash: 'password',
          username: 'legacy-user'
        };
      },
      findById() {
        return null;
      }
    },
    roleAccessService: {
      getLoginRole() {
        return 'registered_user';
      }
    },
    sessionReplacementService: {
      replaceExistingSession() {
        return {
          previousSessionTerminated: false
        };
      }
    },
    verifyPasswordImplementation: async () => true
  });

  const totpResult = await loginService.login({
    emailCanonical: 'totp@example.com',
    password: 'password',
    rememberMe: false
  });
  const legacyResult = await loginService.login({
    emailCanonical: 'legacy@example.com',
    password: 'password',
    rememberMe: true
  });
  const missingArtifactResult = await loginService.login({
    emailCanonical: 'missing-mfa-artifact@example.com',
    password: 'password',
    rememberMe: false
  });

  assert.equal(totpResult.mfaMethod, 'totp');
  assert.equal(legacyResult.mfaMethod, 'one_time_code');
  assert.equal(missingArtifactResult.mfaMethod, 'one_time_code');
  assert.equal(createCalls[0].codeHash, 'ciphertext');
  assert.equal(createCalls[1].codeHash, 'legacy-code-hash');
  assert.equal(createCalls[2].codeHash, 'totp');
});

test('MFA verification rejects replayed TOTP codes with the replay-specific guidance', async () => {
  const authTotpConfig = getAuthTotpConfig();
  const totpSecretSealer = createTotpSecretSealer({
    encryptionKey: authTotpConfig.encryptionKey
  });
  const now = new Date('2026-04-09T18:00:00.000Z');
  const sharedSecret = generateBase32Secret(authTotpConfig.secretLengthBytes);
  const oneTimeCode = generateTotpCode({
    date: now,
    digits: authTotpConfig.digits,
    periodSeconds: authTotpConfig.periodSeconds,
    secret: sharedSecret
  });
  const lastUsedTimeStep = Math.floor(now.getTime() / 1000 / authTotpConfig.periodSeconds);
  const sealedSecret = totpSecretSealer.sealSecret(sharedSecret);
  const registeredAccount = {
    accountId: 'account-1',
    consecutiveFailedCount: 0,
    lockoutUntil: null,
    mfaCodeHash: null,
    mfaEnabled: true,
    mfaTotpLastUsedStep: lastUsedTimeStep,
    mfaTotpSecretCreatedAt: now.toISOString(),
    mfaTotpSecretCiphertext: sealedSecret.secretCiphertext,
    mfaTotpSecretIv: sealedSecret.secretIv,
    mfaTotpSecretTag: sealedSecret.secretTag,
    status: 'active'
  };
  const challengeUpdates = [];
  const loggerEvents = [];
  const service = createMfaVerificationService({
    authTotpConfig,
    clock: {
      now: () => now
    },
    loginService: {
      async completeAuthenticatedLogin() {
        throw new Error('not reached');
      }
    },
    logger: {
      record(event) {
        loggerEvents.push(event);
      }
    },
    mfaChallengeModel: {
      findById() {
        return {
          accountId: 'account-1',
          attemptCount: 0,
          challengeId: 'challenge-1',
          codeHash: 'unused',
          expiresAt: '2026-04-09T18:10:00.000Z',
          rememberMe: false,
          status: 'pending'
        };
      },
      update(challenge) {
        challengeUpdates.push(challenge);
        return challenge;
      }
    },
    policy: {
      mfaChallengeFailureLimit: 3
    },
    registeredPlayerAccountModel: {
      findById() {
        return registeredAccount;
      },
      upsertSecurityState() {
        throw new Error('not reached');
      }
    },
    totpSecretSealer
  });

  await assert.rejects(
    () =>
      service.verifyChallenge({
        mfaChallengeId: 'challenge-1',
        oneTimeCode
      }),
    (error) =>
      error instanceof ApiError &&
      error.errorCode === 'MFA_INVALID_CODE' &&
      /already used/u.test(error.message)
  );

  assert.equal(challengeUpdates[0].status, 'pending');
  assert.equal(loggerEvents[0].eventType, 'mfa_failed');
});

test('SQLite migration runner ignores duplicate column errors and rethrows unexpected failures', () => {
  let duplicateColumnHits = 0;
  assert.doesNotThrow(() => {
    runMigrations({
      exec(statement) {
        if (
          duplicateColumnHits === 0 &&
          statement.includes('ALTER TABLE player_account_security')
        ) {
          duplicateColumnHits += 1;
          throw new Error('duplicate column name: mfa_totp_secret_ciphertext');
        }
      }
    });
  });
  assert.equal(duplicateColumnHits, 1);

  assert.throws(
    () =>
      runMigrations({
        exec() {
          throw new Error('syntax error near CREATE');
        }
      }),
    /syntax error near CREATE/u
  );
});
