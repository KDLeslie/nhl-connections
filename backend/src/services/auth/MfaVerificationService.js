/* Purpose: Verify MFA challenges and complete pending login flows without affecting password lockout counts. */
import { ApiError } from '../../api/error-handler.js';
import { AUTH_ERROR_CODES } from '../../api/auth/errorCodes.js';
import { verifyTotpCode } from '../../security/totp.js';

/**
 * Create the MFA verification service.
 * @param {{
 *   authTotpConfig: ReturnType<import('../../config/authTotp.js').getAuthTotpConfig>,
 *   clock: { now: () => Date },
 *   loginService: { completeAuthenticatedLogin: (options: { account: Record<string, unknown>, rememberMe: boolean }) => Promise<Record<string, unknown>> },
 *   logger: ReturnType<import('./AuthOperationalEventLogger.js').createAuthOperationalEventLogger>,
  *   mfaChallengeModel: ReturnType<import('../../models/auth/MfaChallenge.js').createMfaChallengeModel>,
  *   policy: ReturnType<import('../../config/authPolicy.js').getAuthPolicy>,
  *   registeredPlayerAccountModel: ReturnType<import('../../models/auth/RegisteredPlayerAccount.js').createRegisteredPlayerAccountModel>,
 *   totpSecretSealer: ReturnType<import('../../security/totpSecretSealer.js').createTotpSecretSealer>,
 *   verifySecretImplementation?: (storedHash: string, value: string) => Promise<boolean>
 * }} options
 */
export function createMfaVerificationService({
  authTotpConfig,
  clock,
  loginService,
  logger,
  mfaChallengeModel,
  policy,
  registeredPlayerAccountModel,
  totpSecretSealer,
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

      const account = registeredPlayerAccountModel.findById(challenge.accountId);
      let isValidCode = false;
      let replayedTotp = false;
      let matchedTimeStep = null;

      if (account?.mfaTotpSecretCiphertext) {
        const sharedSecret = totpSecretSealer.unsealSecret({
          secretCiphertext: account.mfaTotpSecretCiphertext,
          secretIv: account.mfaTotpSecretIv,
          secretTag: account.mfaTotpSecretTag
        });
        const verification = verifyTotpCode({
          code: oneTimeCode,
          date: now,
          digits: authTotpConfig.digits,
          lastUsedTimeStep: account.mfaTotpLastUsedStep,
          periodSeconds: authTotpConfig.periodSeconds,
          secret: sharedSecret,
          verificationWindowSteps: authTotpConfig.verificationWindowSteps
        });

        isValidCode = verification.isValid;
        replayedTotp = verification.reason === 'reused';
        matchedTimeStep = verification.matchedTimeStep;
      } else {
        isValidCode = await verifySecret(challenge.codeHash, oneTimeCode);
      }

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
          message: replayedTotp
            ? 'That authenticator code was already used. Wait for the next code and try again.'
            : 'The one-time code is invalid. Please try again.',
          retryable: true,
          status: 401
        });
      }

      mfaChallengeModel.update({
        ...challenge,
        attemptCount: challenge.attemptCount,
        status: 'verified'
      });

      if (account?.mfaTotpSecretCiphertext && Number.isInteger(matchedTimeStep)) {
        registeredPlayerAccountModel.upsertSecurityState({
          accountId: account.accountId,
          accountStatus: account.status,
          consecutiveFailedCount: account.consecutiveFailedCount,
          lockoutUntil: account.lockoutUntil,
          mfaCodeHash: account.mfaCodeHash,
          mfaEnabled: account.mfaEnabled,
          mfaTotpLastUsedStep: matchedTimeStep,
          mfaTotpSecretCiphertext: account.mfaTotpSecretCiphertext,
          mfaTotpSecretCreatedAt: account.mfaTotpSecretCreatedAt,
          mfaTotpSecretIv: account.mfaTotpSecretIv,
          mfaTotpSecretTag: account.mfaTotpSecretTag,
          updatedAt: now.toISOString()
        });
      }

      return loginService.completeAuthenticatedLogin({
        account,
        rememberMe: challenge.rememberMe
      });
    }
  };
}
