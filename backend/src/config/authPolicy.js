/* Purpose: Centralize quantified login, MFA, remember-me, and session-policy defaults. */

const DEFAULTS = Object.freeze({
  concurrentSessionPolicy: 'replace_previous',
  lockoutDurationMinutes: 15,
  lockoutThreshold: 10,
  mfaChallengeFailureLimit: 5,
  mfaChallengeLifetimeMinutes: 10,
  rememberMeLifetimeDays: 30
});

export const PROFILE_REQUIRED_GROUPS = Object.freeze(['identity', 'progress', 'elo']);

/**
 * Parse an integer-like environment value with a safe fallback.
 * @param {string | undefined} value
 * @param {number} fallback
 */
function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Read the secure-login policy from environment variables.
 */
export function getAuthPolicy() {
  return Object.freeze({
    concurrentSessionPolicy:
      process.env.AUTH_CONCURRENT_SESSION_POLICY === 'deny_new'
        ? 'deny_new'
        : DEFAULTS.concurrentSessionPolicy,
    lockoutDurationMinutes: parseInteger(
      process.env.AUTH_LOCKOUT_DURATION_MINUTES,
      DEFAULTS.lockoutDurationMinutes
    ),
    lockoutThreshold: parseInteger(
      process.env.AUTH_LOCKOUT_THRESHOLD,
      DEFAULTS.lockoutThreshold
    ),
    mfaChallengeFailureLimit: parseInteger(
      process.env.AUTH_MFA_CHALLENGE_FAILURE_LIMIT,
      DEFAULTS.mfaChallengeFailureLimit
    ),
    mfaChallengeLifetimeMinutes: parseInteger(
      process.env.AUTH_MFA_CHALLENGE_LIFETIME_MINUTES,
      DEFAULTS.mfaChallengeLifetimeMinutes
    ),
    profileRequiredGroups: PROFILE_REQUIRED_GROUPS,
    rememberMeLifetimeDays: parseInteger(
      process.env.AUTH_REMEMBER_ME_LIFETIME_DAYS,
      DEFAULTS.rememberMeLifetimeDays
    )
  });
}
