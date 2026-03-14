/* Purpose: Verify MFA challenges and complete pending login flows without affecting password lockout counts. */
import { ApiError } from '../../api/error-handler.js';
import { AUTH_ERROR_CODES } from '../../api/auth/errorCodes.js';

/**
 * Create the MFA verification service.
 * @param {{
 *   clock: { now: () => Date },
 *   loginService: { completeAuthenticatedLogin: (options: { account: Record<string, unknown>, rememberMe: boolean }) => Promise<Record<string, unknown>> },
 *   logger: ReturnType<import('./AuthOperationalEventLogger.js').createAuthOperationalEventLogger>,
 *   mfaChallengeModel: ReturnType<import('../../models/auth/MfaChallenge.js').createMfaChallengeModel>,
 *   policy: ReturnType<import('../../config/authPolicy.js').getAuthPolicy>,
 *   registeredPlayerAccountModel: ReturnType<import('../../models/auth/RegisteredPlayerAccount.js').createRegisteredPlayerAccountModel>,
 *   verifySecretImplementation?: (storedHash: string, value: string) => Promise<boolean>
 * }} options
 */
export function createMfaVerificationService({
  clock,
  loginService,
  logger,
  mfaChallengeModel,
  policy,
  registeredPlayerAccountModel,
  verifySecretImplementation
}) {
  const verifySecret =
    verifySecretImplementation ??
    (async (storedHash, value) => storedHash === value);

  return {
    async verifyChallenge({ mfaChallengeId, oneTimeCode }) {
      const challenge = mfaChallengeModel.findById(mfaChallengeId);

      if (!challenge) {
        throw new ApiError({
          errorCode: AUTH_ERROR_CODES.MFA_CHALLENGE_EXPIRED,
          message: 'The MFA challenge is no longer valid. Restart login.',
          status: 410
        });
      }

      const now = clock.now();
      if (challenge.status !== 'pending' || new Date(challenge.expiresAt).getTime() <= now.getTime()) {
        mfaChallengeModel.update({
          ...challenge,
          attemptCount: challenge.attemptCount,
          status: 'expired'
        });
        throw new ApiError({
          errorCode: AUTH_ERROR_CODES.MFA_CHALLENGE_EXPIRED,
          message: 'The MFA challenge is no longer valid. Restart login.',
          status: 410
        });
      }

      const isValidCode = await verifySecret(challenge.codeHash, oneTimeCode);
      if (!isValidCode) {
        const nextAttemptCount = challenge.attemptCount + 1;
        const nextStatus =
          nextAttemptCount >= policy.mfaChallengeFailureLimit ? 'expired' : 'pending';
        mfaChallengeModel.update({
          ...challenge,
          attemptCount: nextAttemptCount,
          status: nextStatus
        });
        logger.record({
          accountId: challenge.accountId,
          eventType: 'mfa_failed',
          metadata: {
            attemptCount: nextAttemptCount,
            challengeStatus: nextStatus
          },
          occurredAt: now.toISOString()
        });

        if (nextStatus !== 'pending') {
          throw new ApiError({
            errorCode: AUTH_ERROR_CODES.MFA_CHALLENGE_EXPIRED,
            message: 'Too many invalid MFA codes were submitted. Restart login.',
            status: 410
          });
        }

        throw new ApiError({
          details: {
            challengeStatus: 'pending'
          },
          errorCode: AUTH_ERROR_CODES.MFA_INVALID_CODE,
          message: 'The one-time code is invalid. Please try again.',
          retryable: true,
          status: 401
        });
      }

      mfaChallengeModel.update({
        ...challenge,
        attemptCount: challenge.attemptCount,
        status: 'verified'
      });
      const account = registeredPlayerAccountModel.findById(challenge.accountId);
      return loginService.completeAuthenticatedLogin({
        account,
        rememberMe: challenge.rememberMe
      });
    }
  };
}
