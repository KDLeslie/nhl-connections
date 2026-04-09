/* Purpose: Validate auth request bodies and normalize profile-denial payload details. */
import { PROFILE_REQUIRED_GROUPS } from '../../config/authPolicy.js';

/**
 * Validate the login request body for either credentials or remember-me token reuse.
 * @param {unknown} payload
 */
export function validateLoginRequest(payload) {
  const body = payload && typeof payload === 'object' ? payload : {};
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const rememberMe = body.rememberMe === true;
  const rememberMeToken =
    typeof body.rememberMeToken === 'string' ? body.rememberMeToken.trim() : '';

  if (rememberMeToken) {
    return {
      input: {
        rememberMeToken
      },
      isValid: true,
      mode: 'remember_me'
    };
  }

  return {
    fieldErrors: [
      ...(email ? [] : [{ field: 'email', message: 'Email is required.', reason: 'required' }]),
      ...(password
        ? []
        : [{ field: 'password', message: 'Password is required.', reason: 'required' }])
    ],
    input: {
      emailCanonical: email.toLowerCase(),
      rememberMe,
      password
    },
    isValid: Boolean(email && password),
    mode: 'credentials'
  };
}

/**
 * Validate MFA verification payloads.
 * @param {unknown} payload
 */
export function validateMfaVerifyRequest(payload) {
  const body = payload && typeof payload === 'object' ? payload : {};
  const mfaChallengeId =
    typeof body.mfaChallengeId === 'string' ? body.mfaChallengeId.trim() : '';
  const oneTimeCode = typeof body.oneTimeCode === 'string' ? body.oneTimeCode.trim() : '';

  return {
    fieldErrors: [
      ...(mfaChallengeId
        ? []
        : [
            {
              field: 'mfaChallengeId',
              message: 'The MFA challenge id is required.',
              reason: 'required'
            }
          ]),
      ...(oneTimeCode
        ? []
        : [
            {
              field: 'oneTimeCode',
              message: 'A one-time code is required.',
              reason: 'required'
            }
          ])
    ],
    input: {
      mfaChallengeId,
      oneTimeCode
    },
    isValid: Boolean(mfaChallengeId && oneTimeCode)
  };
}

/**
 * Validate optional metadata used to label a TOTP provisioning request.
 * @param {unknown} payload
 */
export function validateMfaSetupRequest(payload) {
  const body = payload && typeof payload === 'object' ? payload : {};
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const username = typeof body.username === 'string' ? body.username.trim() : '';

  return {
    input: {
      email,
      username
    },
    isValid: true
  };
}

/**
 * Convert a profile load result into the response details mandated by the feature contract.
 * @param {import('../../models/auth/ProfileLoadResult.js').ProfileLoadResult} profileLoadResult
 */
export function createProfileUnavailableDetails(profileLoadResult) {
  return {
    loginGranted: false,
    missingRequiredGroups: PROFILE_REQUIRED_GROUPS.filter(
      (group) => profileLoadResult.requiredFieldGroups[group] === false
    ),
    requiredFieldGroups: profileLoadResult.requiredFieldGroups,
    retryCondition: 'requires_full_profile_availability'
  };
}
