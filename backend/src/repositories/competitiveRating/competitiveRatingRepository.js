/* Purpose: Provide idempotent competitive-rating persistence and retrieval for UC-25. */
import { randomUUID } from 'node:crypto';
import { createCompetitiveRatingInitializationAttempt } from '../../models/competitiveRating/competitiveRatingInitializationAttemptModel.js';
import {
  COMPETITIVE_RATING_BASELINE,
  createCompetitiveRatingRecord,
  isCompetitiveRatingRecordValid
} from '../../models/competitiveRating/competitiveRatingRecordModel.js';

/**
 * Create a storage-unavailable error for competitive-rating operations.
 */
function createStorageUnavailableError() {
  const error = new Error('Competitive rating storage is temporarily unavailable.');
  error.code = 'COMPETITIVE_RATING_STORAGE_UNAVAILABLE';
  return error;
}

/**
 * Return true when SQLite rejected a duplicate account profile write.
 * @param {unknown} error
 */
function isDuplicateAccountConstraint(error) {
  const message = String(error?.message ?? '');
  return (
    error?.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    message.includes('UNIQUE constraint failed: player_competitive_profiles.account_id')
  );
}

/**
 * Create the competitive-rating repository.
 * @param {{
 *   clock: { now: () => Date },
 *   playerCompetitiveProfileModel: ReturnType<import('../../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   testControls?: {
 *     competitiveRatingStorageFailuresRemaining?: number,
 *     invalidCompetitiveRatingAccounts?: Record<string, boolean> | Set<string> | string[]
 *   }
 * }} options
 */
export function createCompetitiveRatingRepository({
  clock,
  playerCompetitiveProfileModel,
  testControls = {}
}) {
  const lastRetrievedAtByAccountId = new Map();

  function consumeStorageFailureIfRequested() {
    if (
      typeof testControls.competitiveRatingStorageFailuresRemaining === 'number' &&
      testControls.competitiveRatingStorageFailuresRemaining > 0
    ) {
      testControls.competitiveRatingStorageFailuresRemaining -= 1;
      throw createStorageUnavailableError();
    }
  }

  function isInvalidRecordAccount(accountId) {
    const invalidAccounts = testControls.invalidCompetitiveRatingAccounts;

    if (invalidAccounts instanceof Set) {
      return invalidAccounts.has(accountId);
    }

    if (invalidAccounts && typeof invalidAccounts === 'object') {
      return Boolean(invalidAccounts[accountId]);
    }

    return false;
  }

  function toRecord(profile) {
    const lastRetrievedAt =
      lastRetrievedAtByAccountId.get(profile.accountId) ?? profile.initializedAt;

    return createCompetitiveRatingRecord({
      accountId: profile.accountId,
      eloRating: profile.eloRating,
      initializedAt: profile.initializedAt,
      lastRetrievedAt
    });
  }

  return {
    ensureRecord({
      accountId,
      baselineValue = COMPETITIVE_RATING_BASELINE,
      requestedContext
    }) {
      const existingLookup = this.loadRecord(accountId);

      if (existingLookup.state === 'available') {
        return {
          duplicateInitializationSuppressed: false,
          initializationAttempt: null,
          record: existingLookup.record,
          status: 'existing_rating'
        };
      }

      if (existingLookup.state === 'invalid') {
        return {
          duplicateInitializationSuppressed: false,
          initializationAttempt: null,
          reason: 'existing_record_invalid',
          record: existingLookup.record,
          status: 'temporary_unavailable'
        };
      }

      const attemptedAt = clock.now().toISOString();
      const pendingAttempt = createCompetitiveRatingInitializationAttempt({
        accountId,
        attemptId: randomUUID(),
        attemptStatus: 'pending',
        attemptedAt,
        requestedContext
      });

      try {
        playerCompetitiveProfileModel.create({
          accountId,
          eloRating: baselineValue,
          initializedAt: attemptedAt,
          matchHistoryEnabled: true,
          profileId: randomUUID()
        });

        lastRetrievedAtByAccountId.set(accountId, attemptedAt);

        return {
          duplicateInitializationSuppressed: false,
          initializationAttempt: {
            ...pendingAttempt,
            attemptStatus: 'persisted',
            baselineValueApplied: baselineValue,
            resolvedAt: attemptedAt
          },
          record: createCompetitiveRatingRecord({
            accountId,
            eloRating: baselineValue,
            initializedAt: attemptedAt,
            lastRetrievedAt: attemptedAt
          }),
          status: 'baseline_created'
        };
      } catch (error) {
        if (isDuplicateAccountConstraint(error)) {
          const duplicateLookup = this.loadRecord(accountId);

          if (duplicateLookup.state === 'available') {
            return {
              duplicateInitializationSuppressed: true,
              initializationAttempt: {
                ...pendingAttempt,
                attemptStatus: 'persisted',
                baselineValueApplied: duplicateLookup.record.eloRating,
                resolvedAt: clock.now().toISOString()
              },
              record: duplicateLookup.record,
              status: 'existing_rating'
            };
          }
        }

        const storageError = createStorageUnavailableError();
        storageError.initializationAttempt = {
          ...pendingAttempt,
          attemptStatus: 'failed_temporary',
          resolvedAt: clock.now().toISOString()
        };
        throw storageError;
      }
    },
    loadRecord(accountId) {
      consumeStorageFailureIfRequested();
      const profile = playerCompetitiveProfileModel.findByAccountId(accountId);

      if (!profile) {
        return {
          record: null,
          state: 'missing'
        };
      }

      const record = toRecord(profile);
      const isValid = isCompetitiveRatingRecordValid(record) && !isInvalidRecordAccount(accountId);

      if (!isValid) {
        return {
          record,
          state: 'invalid'
        };
      }

      return {
        record,
        state: 'available'
      };
    },
    touchLastRetrievedAt(accountId) {
      consumeStorageFailureIfRequested();
      const lastRetrievedAt = clock.now().toISOString();
      lastRetrievedAtByAccountId.set(accountId, lastRetrievedAt);
      return lastRetrievedAt;
    }
  };
}
