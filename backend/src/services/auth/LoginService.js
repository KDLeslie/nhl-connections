/* Purpose: Coordinate secure login, remember-me rotation, profile gating, and logout behavior. */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';
import { AUTH_ERROR_CODES } from '../../api/auth/errorCodes.js';

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function createRememberMeToken() {
  return randomBytes(24).toString('base64url');
}

/**
 * Create the secure-login service.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   clock: { now: () => Date },
 *   lockoutPolicyService: ReturnType<import('./LockoutPolicyService.js').createLockoutPolicyService>,
 *   logger: ReturnType<import('./AuthOperationalEventLogger.js').createAuthOperationalEventLogger>,
 *   mfaChallengeModel: ReturnType<import('../../models/auth/MfaChallenge.js').createMfaChallengeModel>,
 *   policy: ReturnType<import('../../config/authPolicy.js').getAuthPolicy>,
 *   profileCompletenessService: ReturnType<import('./ProfileCompletenessService.js').createProfileCompletenessService>,
 *   registeredPlayerAccountModel: ReturnType<import('../../models/auth/RegisteredPlayerAccount.js').createRegisteredPlayerAccountModel>,
 *   roleAccessService: ReturnType<import('./RoleAccessService.js').createRoleAccessService>,
 *   sessionReplacementService: ReturnType<import('./SessionReplacementService.js').createSessionReplacementService>,
 *   verifyPasswordImplementation?: (storedHash: string, password: string) => Promise<boolean>
 * }} options
 */
export function createLoginService({
  authenticatedSessionModel,
  clock,
  lockoutPolicyService,
  logger,
  mfaChallengeModel,
  policy,
  profileCompletenessService,
  registeredPlayerAccountModel,
  roleAccessService,
  sessionReplacementService,
  verifyPasswordImplementation
}) {
  const verifyPassword =
    verifyPasswordImplementation ??
    (async (storedHash, password) => storedHash === password);

  async function validateCredentials(emailCanonical, password) {
    const account = registeredPlayerAccountModel.findByEmailCanonical(emailCanonical);
    if (!account) {
      throw new ApiError({
        errorCode: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: 'The email or password is incorrect.',
        status: 401
      });
    }

    if (lockoutPolicyService.isLocked(account)) {
      throw new ApiError({
        details: {
          lockoutRemainingSeconds: lockoutPolicyService.getLockoutRemainingSeconds(account)
        },
        errorCode: AUTH_ERROR_CODES.ACCOUNT_LOCKED,
        message: 'This account is temporarily locked.',
        status: 423
      });
    }

    const isValidPassword = await verifyPassword(account.passwordHash, password);
    if (!isValidPassword) {
      const outcome = lockoutPolicyService.recordInvalidCredentials(account);
      logger.record({
        accountId: account.accountId,
        eventType: outcome.lockoutTriggered ? 'lockout_triggered' : 'login_failed',
        metadata: {
          remainingAttemptsBeforeLockout: outcome.remainingAttemptsBeforeLockout
        },
        occurredAt: clock.now().toISOString()
      });

      if (outcome.lockoutTriggered) {
        throw new ApiError({
          details: {
            lockoutRemainingSeconds: policy.lockoutDurationMinutes * 60
          },
          errorCode: AUTH_ERROR_CODES.ACCOUNT_LOCKED,
          message: 'This account is temporarily locked.',
          status: 423
        });
      }

      throw new ApiError({
        details: {
          remainingAttemptsBeforeLockout: outcome.remainingAttemptsBeforeLockout
        },
        errorCode: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: 'The email or password is incorrect.',
        status: 401
      });
    }

    return account;
  }

  return {
    async completeAuthenticatedLogin({ account, rememberMe }) {
      const now = clock.now();
      const nowIso = now.toISOString();
      const sessionId = randomUUID();
      const replacementOutcome = sessionReplacementService.replaceExistingSession({
        accountId: account.accountId,
        newSessionId: sessionId
      });
      const rememberMeToken = rememberMe ? createRememberMeToken() : null;
      const rememberMeExpiresAt = rememberMe
        ? new Date(now.getTime() + policy.rememberMeLifetimeDays * 24 * 60 * 60 * 1000).toISOString()
        : null;
      const session = authenticatedSessionModel.create({
        accountId: account.accountId,
        createdAt: nowIso,
        lastAuthenticatedAt: nowIso,
        rememberMe,
        rememberMeExpiresAt,
        rememberMeTokenHash: rememberMeToken ? hashToken(rememberMeToken) : null,
        role: roleAccessService.getLoginRole(),
        sessionId,
        status: 'active',
        updatedAt: nowIso
      });
      const profileLoadResult = profileCompletenessService.loadProfile(account);

      if (profileLoadResult.status !== 'complete') {
        const eventType =
          profileLoadResult.status === 'failed' ? 'profile_load_failed' : 'profile_load_partial';
        logger.record({
          accountId: account.accountId,
          eventType,
          metadata: {
            missingFields: profileLoadResult.missingFields,
            requiredFieldGroups: profileLoadResult.requiredFieldGroups
          },
          occurredAt: nowIso,
          sessionId
        });
        authenticatedSessionModel.update({
          ...session,
          rememberMeExpiresAt: null,
          rememberMeTokenHash: null,
          sessionId,
          status: 'terminated',
          terminatedAt: nowIso,
          terminationReason: 'profile_unavailable',
          updatedAt: nowIso
        });
        throw new ApiError({
          details: {
            loginGranted: false,
            missingRequiredGroups: profileLoadResult.missingFields,
            requiredFieldGroups: profileLoadResult.requiredFieldGroups,
            retryCondition: 'requires_full_profile_availability'
          },
          errorCode: AUTH_ERROR_CODES.PROFILE_UNAVAILABLE,
          message:
            profileLoadResult.status === 'failed'
              ? 'Profile data is temporarily unavailable. Please try again shortly.'
              : 'Profile data is incomplete. Retry when full profile availability is restored.',
          retryable: true,
          status: 503
        });
      }

      lockoutPolicyService.clearFailures(account);
      return {
        accountId: account.accountId,
        displacedSessionAt: replacementOutcome.displacedSessionAt,
        previousSessionTerminated: replacementOutcome.previousSessionTerminated,
        reasonCode: replacementOutcome.reasonCode ?? null,
        recommendedNextAction: replacementOutcome.recommendedNextAction ?? null,
        rememberMeToken,
        role: session.role,
        sessionId,
        sessionStatus: session.status,
        supportReference: replacementOutcome.supportReference ?? null,
        username: account.username
      };
    },
    async login({ emailCanonical, password, rememberMe }) {
      const account = await validateCredentials(emailCanonical, password);

      if (account.mfaEnabled) {
        const issuedAt = clock.now();
        const expiresAt = new Date(
          issuedAt.getTime() + policy.mfaChallengeLifetimeMinutes * 60 * 1000
        ).toISOString();
        const isTotpAccount = Boolean(account.mfaTotpSecretCiphertext);
        const challenge = mfaChallengeModel.create({
          accountId: account.accountId,
          attemptCount: 0,
          challengeId: randomUUID(),
          codeHash: account.mfaCodeHash ?? account.mfaTotpSecretCiphertext ?? 'totp',
          expiresAt,
          issuedAt: issuedAt.toISOString(),
          rememberMe,
          status: 'pending'
        });

        return {
          mfaChallengeId: challenge.challengeId,
          mfaMethod: isTotpAccount ? 'totp' : 'one_time_code',
          mfaRequired: true
        };
      }

      return this.completeAuthenticatedLogin({
        account,
        rememberMe
      });
    },
    async loginWithRememberMeToken({ rememberMeToken }) {
      const now = clock.now();
      const session = authenticatedSessionModel.findByRememberMeTokenHash(hashToken(rememberMeToken));

      if (
        !session ||
        session.status !== 'active' ||
        !session.rememberMeExpiresAt ||
        new Date(session.rememberMeExpiresAt).getTime() <= now.getTime()
      ) {
        if (session) {
          authenticatedSessionModel.update({
            ...session,
            rememberMeExpiresAt: null,
            rememberMeTokenHash: null,
            sessionId: session.sessionId,
            updatedAt: now.toISOString()
          });
        }

        throw new ApiError({
          errorCode: AUTH_ERROR_CODES.REMEMBER_ME_REAUTH_REQUIRED,
          message: 'Automatic sign-in is not available. Please log in again.',
          status: 401
        });
      }

      const account = registeredPlayerAccountModel.findById(session.accountId);
      const profileLoadResult = profileCompletenessService.loadProfile(account);
      if (profileLoadResult.status !== 'complete') {
        authenticatedSessionModel.update({
          ...session,
          rememberMeExpiresAt: null,
          rememberMeTokenHash: null,
          sessionId: session.sessionId,
          status: 'terminated',
          terminatedAt: now.toISOString(),
          terminationReason: 'profile_unavailable',
          updatedAt: now.toISOString()
        });
        throw new ApiError({
          details: {
            loginGranted: false,
            missingRequiredGroups: profileLoadResult.missingFields,
            requiredFieldGroups: profileLoadResult.requiredFieldGroups,
            retryCondition: 'requires_full_profile_availability'
          },
          errorCode: AUTH_ERROR_CODES.PROFILE_UNAVAILABLE,
          message: 'Profile data is unavailable. Please log in again once it is restored.',
          retryable: true,
          status: 503
        });
      }

      const rotatedRememberMeToken = createRememberMeToken();
      const rememberMeExpiresAt = new Date(
        now.getTime() + policy.rememberMeLifetimeDays * 24 * 60 * 60 * 1000
      ).toISOString();
      authenticatedSessionModel.update({
        ...session,
        lastAuthenticatedAt: now.toISOString(),
        rememberMeExpiresAt,
        rememberMeTokenHash: hashToken(rotatedRememberMeToken),
        sessionId: session.sessionId,
        status: 'active',
        updatedAt: now.toISOString()
      });

      return {
        accountId: account.accountId,
        previousSessionTerminated: false,
        reasonCode: null,
        recommendedNextAction: null,
        rememberMeToken: rotatedRememberMeToken,
        role: session.role,
        sessionId: session.sessionId,
        sessionStatus: 'active',
        supportReference: null,
        username: account.username
      };
    },
    logout({ sessionId }) {
      const session = authenticatedSessionModel.findById(sessionId);
      if (!session) {
        return;
      }

      const nowIso = clock.now().toISOString();
      authenticatedSessionModel.update({
        ...session,
        rememberMeExpiresAt: null,
        rememberMeTokenHash: null,
        sessionId: session.sessionId,
        status: 'terminated',
        terminatedAt: nowIso,
        terminationReason: 'explicit_logout',
        updatedAt: nowIso
      });
      authenticatedSessionModel.clearRememberTokensForAccount({
        accountId: session.accountId,
        updatedAt: nowIso
      });
    }
  };
}
