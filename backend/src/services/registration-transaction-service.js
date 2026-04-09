/* Purpose: Create the account/profile/idempotency records atomically so failures fully roll back. */
import { randomUUID } from 'node:crypto';
import { ApiError } from '../api/error-handler.js';
import { resolveRegistrationRole } from '../security/registration-role-guard.js';
import { verifyTotpCode } from '../security/totp.js';

/**
 * Create the transactional registration write service.
 * @param {{
 *   authTotpConfig: ReturnType<import('../config/authTotp.js').getAuthTotpConfig>,
 *   db: import('better-sqlite3').Database,
 *   clock: { now: () => Date },
 *   mfaTotpSetupModel: ReturnType<import('../models/auth/MfaTotpSetup.js').createMfaTotpSetupModel>,
 *   playerAccountModel: ReturnType<import('../models/player-account.js').createPlayerAccountModel>,
 *   playerCompetitiveProfileModel: ReturnType<import('../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   registrationIdempotencyModel: ReturnType<import('../models/registration-idempotency.js').createRegistrationIdempotencyModel>,
 *   totpSecretSealer: ReturnType<import('../security/totpSecretSealer.js').createTotpSecretSealer>,
 *   testControls?: { failNextCreation?: boolean }
 * }} options
 */
export function createRegistrationTransactionService({
  authTotpConfig,
  db,
  clock,
  mfaTotpSetupModel,
  playerAccountModel,
  playerCompetitiveProfileModel,
  registrationIdempotencyModel,
  totpSecretSealer,
  testControls = {}
}) {
  const performTransaction = db.transaction((registration) => {
    const upsertSecurityStatement = db.prepare(`
      INSERT INTO player_account_security (
        account_id,
        account_status,
        consecutive_failed_count,
        lockout_until,
        mfa_enabled,
        mfa_code_hash,
        mfa_totp_last_used_step,
        mfa_totp_secret_ciphertext,
        mfa_totp_secret_created_at,
        mfa_totp_secret_iv,
        mfa_totp_secret_tag,
        updated_at
      ) VALUES (
        @accountId,
        @accountStatus,
        @consecutiveFailedCount,
        @lockoutUntil,
        @mfaEnabled,
        @mfaCodeHash,
        @mfaTotpLastUsedStep,
        @mfaTotpSecretCiphertext,
        @mfaTotpSecretCreatedAt,
        @mfaTotpSecretIv,
        @mfaTotpSecretTag,
        @updatedAt
      )
      ON CONFLICT(account_id) DO UPDATE SET
        account_status = excluded.account_status,
        consecutive_failed_count = excluded.consecutive_failed_count,
        lockout_until = excluded.lockout_until,
        mfa_enabled = excluded.mfa_enabled,
        mfa_code_hash = excluded.mfa_code_hash,
        mfa_totp_last_used_step = excluded.mfa_totp_last_used_step,
        mfa_totp_secret_ciphertext = excluded.mfa_totp_secret_ciphertext,
        mfa_totp_secret_created_at = excluded.mfa_totp_secret_created_at,
        mfa_totp_secret_iv = excluded.mfa_totp_secret_iv,
        mfa_totp_secret_tag = excluded.mfa_totp_secret_tag,
        updated_at = excluded.updated_at
    `);
    const replaySince = new Date(clock.now().getTime() - 10 * 60 * 1000);
    const replay = registrationIdempotencyModel.findRecentByFingerprint({
      fingerprint: registration.fingerprint,
      since: replaySince
    });

    if (replay) {
      return {
        account: playerAccountModel.findById(replay.accountId),
        isReplay: true,
        profile: playerCompetitiveProfileModel.findByAccountId(replay.accountId)
      };
    }

    const existing = playerAccountModel.findByIdentity(registration.input);
    const fieldErrors = [];
    if (existing.byUsername) {
      fieldErrors.push({
        field: 'username',
        message: 'Username is already in use.',
        reason: 'duplicate_username'
      });
    }

    if (existing.byEmail) {
      fieldErrors.push({
        field: 'email',
        message: 'Email is already in use.',
        reason: 'duplicate_email'
      });
    }

    if (fieldErrors.length > 0) {
      throw new ApiError({
        status: 409,
        errorCode: fieldErrors.length === 1 ? fieldErrors[0].reason : 'validation_failed',
        fieldErrors,
        message: 'The registration details are already in use.'
      });
    }

    const createdAt = clock.now().toISOString();
    const accountId = randomUUID();
    const account = playerAccountModel.create({
      accountId,
      createdAt,
      creationSource: 'self_registration',
      emailCanonical: registration.input.emailCanonical,
      passwordHash: registration.passwordHash,
      role: resolveRegistrationRole({
        currentRole: registration.currentRole,
        succeeded: true
      }),
      status: 'active',
      username: registration.input.username
    });

    let mfaSecurityState = {
      mfaCodeHash: null,
      mfaEnabled: registration.input.mfaEnabled ? 1 : 0,
      mfaTotpLastUsedStep: null,
      mfaTotpSecretCiphertext: null,
      mfaTotpSecretCreatedAt: null,
      mfaTotpSecretIv: null,
      mfaTotpSecretTag: null
    };

    if (registration.input.mfaEnabled) {
      const setup = mfaTotpSetupModel.findById(registration.input.mfaSetupId);
      const now = clock.now();

      if (
        !setup ||
        setup.status !== 'pending' ||
        new Date(setup.expiresAt).getTime() <= now.getTime()
      ) {
        throw new ApiError({
          status: 400,
          errorCode: 'invalid_mfa_setup',
          fieldErrors: [
            {
              field: 'mfaSetupId',
              message:
                'Your authenticator setup expired. Generate a new MFA setup and try again.',
              reason: 'invalid_mfa_setup'
            }
          ],
          message: 'The registration request is invalid.'
        });
      }

      const sharedSecret = totpSecretSealer.unsealSecret({
        secretCiphertext: setup.secretCiphertext,
        secretIv: setup.secretIv,
        secretTag: setup.secretTag
      });
      const verification = verifyTotpCode({
        code: registration.input.mfaCode,
        date: now,
        digits: authTotpConfig.digits,
        periodSeconds: authTotpConfig.periodSeconds,
        secret: sharedSecret,
        verificationWindowSteps: authTotpConfig.verificationWindowSteps
      });

      if (!verification.isValid) {
        throw new ApiError({
          status: 400,
          errorCode: 'invalid_mfa_code',
          fieldErrors: [
            {
              field: 'mfaCode',
              message:
                'The authenticator code is invalid or expired. Confirm setup with a current code.',
              reason: 'invalid_mfa_code'
            }
          ],
          message: 'The registration request is invalid.'
        });
      }

      mfaSecurityState = {
        mfaCodeHash: null,
        mfaEnabled: 1,
        mfaTotpLastUsedStep: null,
        mfaTotpSecretCiphertext: setup.secretCiphertext,
        mfaTotpSecretCreatedAt: createdAt,
        mfaTotpSecretIv: setup.secretIv,
        mfaTotpSecretTag: setup.secretTag
      };
    }

    upsertSecurityStatement.run({
      accountId,
      accountStatus: account.status,
      consecutiveFailedCount: 0,
      lockoutUntil: null,
      ...mfaSecurityState,
      updatedAt: createdAt
    });

    if (registration.input.mfaEnabled) {
      mfaTotpSetupModel.updateStatus({
        setupId: registration.input.mfaSetupId,
        status: 'consumed'
      });
    }

    if (testControls.failNextCreation) {
      testControls.failNextCreation = false;
      throw new Error('Simulated account creation failure');
    }

    const profile = playerCompetitiveProfileModel.create({
      accountId,
      eloRating: 1000,
      initializedAt: createdAt,
      matchHistoryEnabled: true,
      profileId: randomUUID()
    });

    registrationIdempotencyModel.create({
      accountId,
      createdAt,
      emailCanonical: registration.input.emailCanonical,
      idempotencyFingerprint: registration.fingerprint,
      username: registration.input.username
    });

    return {
      account,
      isReplay: false,
      profile
    };
  });

  return {
    /**
     * Atomically create the account, profile, and idempotency record.
     * @param {{
     *   currentRole: string,
     *   fingerprint: string,
     *   input: { username: string, emailCanonical: string },
     *   passwordHash: string
     * }} registration
     */
    create(registration) {
      try {
        return performTransaction(registration);
      } catch (error) {
        if (error instanceof ApiError) {
          throw error;
        }

        throw new ApiError({
          status: 503,
          errorCode: 'ACCOUNT_CREATION_FAILED',
          message: 'The account could not be created right now. Please try again later.',
          retryable: true
        });
      }
    }
  };
}
