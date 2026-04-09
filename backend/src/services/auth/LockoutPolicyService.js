/* Purpose: Enforce the quantified password-failure lockout policy and reset behavior. */
import { randomUUID } from 'node:crypto';

/**
 * Create the lockout policy service.
 * @param {{
 *   authenticationAttemptModel: ReturnType<import('../../models/auth/AuthenticationAttempt.js').createAuthenticationAttemptModel>,
 *   clock: { now: () => Date },
 *   policy: ReturnType<import('../../config/authPolicy.js').getAuthPolicy>,
 *   registeredPlayerAccountModel: ReturnType<import('../../models/auth/RegisteredPlayerAccount.js').createRegisteredPlayerAccountModel>
 * }} options
 */
export function createLockoutPolicyService({
  authenticationAttemptModel,
  clock,
  policy,
  registeredPlayerAccountModel
}) {
  return {
    clearFailures(account) {
      const nowIso = clock.now().toISOString();
      registeredPlayerAccountModel.upsertSecurityState({
        accountId: account.accountId,
        accountStatus: 'active',
        consecutiveFailedCount: 0,
        lockoutUntil: null,
        mfaCodeHash: account.mfaCodeHash,
        mfaEnabled: account.mfaEnabled,
        mfaTotpLastUsedStep: account.mfaTotpLastUsedStep,
        mfaTotpSecretCiphertext: account.mfaTotpSecretCiphertext,
        mfaTotpSecretCreatedAt: account.mfaTotpSecretCreatedAt,
        mfaTotpSecretIv: account.mfaTotpSecretIv,
        mfaTotpSecretTag: account.mfaTotpSecretTag,
        updatedAt: nowIso
      });
      authenticationAttemptModel.create({
        accountId: account.accountId,
        attemptId: randomUUID(),
        attemptedAt: nowIso,
        consecutiveFailedCount: 0,
        lockoutTriggered: false,
        result: 'success'
      });
    },
    getLockoutRemainingSeconds(account) {
      if (!account.lockoutUntil) {
        return 0;
      }

      const remainingMilliseconds = new Date(account.lockoutUntil).getTime() - clock.now().getTime();
      return remainingMilliseconds > 0 ? Math.ceil(remainingMilliseconds / 1000) : 0;
    },
    isLocked(account) {
      return this.getLockoutRemainingSeconds(account) > 0;
    },
    recordInvalidCredentials(account) {
      const now = clock.now();
      const nowIso = now.toISOString();
      const nextFailedCount = (account.consecutiveFailedCount ?? 0) + 1;
      const lockoutTriggered = nextFailedCount >= policy.lockoutThreshold;
      const lockoutUntil = lockoutTriggered
        ? new Date(now.getTime() + policy.lockoutDurationMinutes * 60 * 1000).toISOString()
        : null;

      registeredPlayerAccountModel.upsertSecurityState({
        accountId: account.accountId,
        accountStatus: lockoutTriggered ? 'locked' : 'active',
        consecutiveFailedCount: nextFailedCount,
        lockoutUntil,
        mfaCodeHash: account.mfaCodeHash,
        mfaEnabled: account.mfaEnabled,
        mfaTotpLastUsedStep: account.mfaTotpLastUsedStep,
        mfaTotpSecretCiphertext: account.mfaTotpSecretCiphertext,
        mfaTotpSecretCreatedAt: account.mfaTotpSecretCreatedAt,
        mfaTotpSecretIv: account.mfaTotpSecretIv,
        mfaTotpSecretTag: account.mfaTotpSecretTag,
        updatedAt: nowIso
      });
      authenticationAttemptModel.create({
        accountId: account.accountId,
        attemptId: randomUUID(),
        attemptedAt: nowIso,
        consecutiveFailedCount: nextFailedCount,
        lockoutTriggered,
        result: lockoutTriggered ? 'locked' : 'invalid_credentials'
      });

      return {
        lockoutTriggered,
        lockoutUntil,
        remainingAttemptsBeforeLockout: Math.max(policy.lockoutThreshold - nextFailedCount, 0)
      };
    }
  };
}
