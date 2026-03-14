/* Purpose: Create the account/profile/idempotency records atomically so failures fully roll back. */
import { randomUUID } from 'node:crypto';
import { ApiError } from '../api/error-handler.js';
import { resolveRegistrationRole } from '../security/registration-role-guard.js';

/**
 * Create the transactional registration write service.
 * @param {{
 *   db: import('better-sqlite3').Database,
 *   clock: { now: () => Date },
 *   playerAccountModel: ReturnType<import('../models/player-account.js').createPlayerAccountModel>,
 *   playerCompetitiveProfileModel: ReturnType<import('../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   registrationIdempotencyModel: ReturnType<import('../models/registration-idempotency.js').createRegistrationIdempotencyModel>,
 *   testControls?: { failNextCreation?: boolean }
 * }} options
 */
export function createRegistrationTransactionService({
  db,
  clock,
  playerAccountModel,
  playerCompetitiveProfileModel,
  registrationIdempotencyModel,
  testControls = {}
}) {
  const performTransaction = db.transaction((registration) => {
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
