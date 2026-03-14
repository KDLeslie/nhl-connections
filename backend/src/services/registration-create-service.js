/* Purpose: Orchestrate idempotent registration creation and replay-safe duplicate handling. */
import { ApiError } from '../api/error-handler.js';
import { hashPassword } from '../security/password-hasher.js';

const IDEMPOTENCY_WINDOW_MS = 10 * 60 * 1000;

/**
 * Create the registration creation service.
 * @param {{
 *   clock: { now: () => Date },
 *   metricCollector: ReturnType<import('../observability/registration-metrics.js').createRegistrationMetrics>,
 *   playerAccountModel: ReturnType<import('../models/player-account.js').createPlayerAccountModel>,
 *   playerCompetitiveProfileModel: ReturnType<import('../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   registrationIdempotencyModel: ReturnType<import('../models/registration-idempotency.js').createRegistrationIdempotencyModel>,
 *   registrationTransactionService: ReturnType<import('./registration-transaction-service.js').createRegistrationTransactionService>,
 *   securityEventLogger: ReturnType<import('../observability/security-events.js').createSecurityEventLogger>
 * }} options
 */
export function createRegistrationCreateService({
  clock,
  hashPasswordImplementation = hashPassword,
  metricCollector,
  playerAccountModel,
  playerCompetitiveProfileModel,
  registrationIdempotencyModel,
  registrationTransactionService,
  securityEventLogger
}) {
  /**
   * Resolve a successful replay record into a response-ready object.
   * @param {{ accountId: string }} replayRecord
   */
  function hydrateReplay(replayRecord) {
    const account = playerAccountModel.findById(replayRecord.accountId);
    const profile = playerCompetitiveProfileModel.findByAccountId(replayRecord.accountId);

    if (!account || !profile) {
      throw new Error('Idempotency record exists without the expected account/profile state.');
    }

    return {
      account,
      isReplay: true,
      profile
    };
  }

  return {
    /**
     * Return a prior success outcome when the fingerprint matches inside the replay window.
     * @param {string} fingerprint
     */
    findReplay(fingerprint) {
      const since = new Date(clock.now().getTime() - IDEMPOTENCY_WINDOW_MS);
      const replay = registrationIdempotencyModel.findRecentByFingerprint({
        fingerprint,
        since
      });

      if (!replay) {
        return null;
      }

      const outcome = hydrateReplay(replay);
      const occurredAt = clock.now();
      metricCollector.recordIdempotentSuppression(occurredAt);
      securityEventLogger.record({
        eventType: 'idempotent_suppressed',
        identityKey: `${outcome.account.username}::${outcome.account.emailCanonical}`,
        metadata: {
          accountId: outcome.account.accountId
        },
        occurredAt: occurredAt.toISOString()
      });
      return outcome;
    },
    /**
     * Create a new account when no recent replay exists.
     * @param {{
     *   currentRole: string,
     *   fingerprint: string,
     *   input: { username: string, emailCanonical: string, password: string }
     * }} registration
     */
    async register(registration) {
      const replay = this.findReplay(registration.fingerprint);
      if (replay) {
        return replay;
      }

      const passwordHash = await hashPasswordImplementation(registration.input.password);
      const result = registrationTransactionService.create({
        currentRole: registration.currentRole,
        fingerprint: registration.fingerprint,
        input: registration.input,
        passwordHash
      });

      if (result.isReplay) {
        const occurredAt = clock.now();
        metricCollector.recordIdempotentSuppression(occurredAt);
        securityEventLogger.record({
          eventType: 'idempotent_suppressed',
          identityKey: `${result.account.username}::${result.account.emailCanonical}`,
          metadata: {
            accountId: result.account.accountId
          },
          occurredAt: occurredAt.toISOString()
        });
        return result;
      }

      metricCollector.recordSuccessfulRegistration(clock.now());
      return {
        ...result,
        isReplay: false
      };
    },
    /**
     * Map a race-resolved duplicate outcome into either replay success or duplicate validation.
     * @param {{ fingerprint: string, input: { username: string, emailCanonical: string } }} registration
     */
    resolveDuplicateAfterRace(registration) {
      const replay = this.findReplay(registration.fingerprint);
      if (replay) {
        return replay;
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

      throw new ApiError({
        status: 409,
        errorCode: fieldErrors.length === 1 ? fieldErrors[0].reason : 'validation_failed',
        fieldErrors,
        message: 'The registration details are already in use.'
      });
    }
  };
}
