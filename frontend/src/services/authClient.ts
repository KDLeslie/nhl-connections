/* Purpose: Map auth API responses into UI-friendly result unions for login, MFA, and logout flows. */
import { postJson } from './apiClient';

export interface LoginCredentialsPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RememberMePayload {
  rememberMeToken: string;
}

export interface AuthSuccessResult {
  accountId: string;
  displacedSessionAt: string | null;
  kind: 'success';
  previousSessionTerminated: boolean;
  reasonCode: string | null;
  recommendedNextAction: string | null;
  rememberMeToken?: string;
  role: 'registered_user';
  sessionId: string;
  sessionStatus: 'active';
  supportReference: string | null;
  username: string;
}

export interface AuthMfaRequiredResult {
  kind: 'mfa_required';
  mfaChallengeId: string;
  mfaMethod: 'one_time_code' | 'totp';
  mfaRequired: true;
}

export interface AuthErrorResult {
  challengeStatus?: 'pending';
  errorCode: string;
  kind:
    | 'invalid_credentials'
    | 'locked'
    | 'mfa_expired'
    | 'mfa_invalid'
    | 'profile_unavailable'
    | 'reauth_required';
  lockoutRemainingSeconds?: number;
  message: string;
  missingRequiredGroups?: string[];
  requiredFieldGroups?: {
    elo: boolean;
    identity: boolean;
    progress: boolean;
  };
  remainingAttemptsBeforeLockout?: number;
  retryCondition?: string;
  retryable?: boolean;
}

export type LoginResult = AuthErrorResult | AuthMfaRequiredResult | AuthSuccessResult;

interface AuthApiErrorPayload {
  challengeStatus?: 'pending';
  errorCode: string;
  lockoutRemainingSeconds?: number;
  message: string;
  missingRequiredGroups?: string[];
  previousSessionTerminated?: boolean;
  reasonCode?: string | null;
  recommendedNextAction?: string | null;
  remainingAttemptsBeforeLockout?: number;
  requiredFieldGroups?: {
    elo: boolean;
    identity: boolean;
    progress: boolean;
  };
  retryCondition?: string;
  retryable?: boolean;
  sessionId?: string;
  supportReference?: string | null;
}

interface AuthApiSuccessPayload {
  accountId: string;
  displacedSessionAt?: string | null;
  mfaChallengeId?: string;
  mfaMethod?: 'one_time_code' | 'totp';
  mfaRequired?: true;
  previousSessionTerminated?: boolean;
  reasonCode?: string | null;
  recommendedNextAction?: string | null;
  rememberMeToken?: string;
  role?: 'registered_user';
  sessionId?: string;
  sessionStatus?: 'active';
  supportReference?: string | null;
  username?: string;
}

/**
 * Convert API responses into a stable login result union.
 */
function mapAuthResponse(
  status: number,
  payload: AuthApiErrorPayload | AuthApiSuccessPayload
): LoginResult {
  if (status === 200) {
    const data = payload as AuthApiSuccessPayload;
    return {
      accountId: data.accountId,
      displacedSessionAt: data.displacedSessionAt ?? null,
      kind: 'success',
      previousSessionTerminated: Boolean(data.previousSessionTerminated),
      reasonCode: data.reasonCode ?? null,
      recommendedNextAction: data.recommendedNextAction ?? null,
      rememberMeToken: data.rememberMeToken,
      role: data.role ?? 'registered_user',
      sessionId: data.sessionId ?? '',
      sessionStatus: data.sessionStatus ?? 'active',
      supportReference: data.supportReference ?? null,
      username: data.username ?? data.accountId
    };
  }

  if (status === 202) {
    const data = payload as AuthApiSuccessPayload;
    return {
      kind: 'mfa_required',
      mfaChallengeId: data.mfaChallengeId ?? '',
      mfaMethod: data.mfaMethod ?? 'one_time_code',
      mfaRequired: true
    };
  }

  const data = payload as AuthApiErrorPayload;
  if (status === 423) {
    return {
      errorCode: data.errorCode,
      kind: 'locked',
      lockoutRemainingSeconds: data.lockoutRemainingSeconds ?? 0,
      message: data.message
    };
  }

  if (status === 503) {
    return {
      errorCode: data.errorCode,
      kind: 'profile_unavailable',
      message: data.message,
      missingRequiredGroups: data.missingRequiredGroups ?? [],
      requiredFieldGroups: data.requiredFieldGroups,
      retryCondition: data.retryCondition,
      retryable: data.retryable
    };
  }

  if (status === 410) {
    return {
      errorCode: data.errorCode,
      kind: 'mfa_expired',
      message: data.message
    };
  }

  if (data.errorCode === 'MFA_INVALID_CODE') {
    return {
      challengeStatus: data.challengeStatus,
      errorCode: data.errorCode,
      kind: 'mfa_invalid',
      message: data.message,
      retryable: data.retryable
    };
  }

  if (data.errorCode === 'REMEMBER_ME_REAUTH_REQUIRED') {
    return {
      errorCode: data.errorCode,
      kind: 'reauth_required',
      message: data.message
    };
  }

  return {
    errorCode: data.errorCode,
    kind: 'invalid_credentials',
    message: data.message,
    remainingAttemptsBeforeLockout: data.remainingAttemptsBeforeLockout
  };
}

/**
 * Submit credential or remember-me login requests.
 */
export async function loginPlayer(
  payload: LoginCredentialsPayload | RememberMePayload
): Promise<LoginResult> {
  const response = await postJson<AuthApiErrorPayload | AuthApiSuccessPayload>(
    '/api/auth/login',
    payload
  );
  return mapAuthResponse(response.status, response.data);
}

/**
 * Submit a one-time MFA verification request.
 */
export async function verifyMfaChallenge(payload: {
  mfaChallengeId: string;
  oneTimeCode: string;
}): Promise<LoginResult> {
  const response = await postJson<AuthApiErrorPayload | AuthApiSuccessPayload>(
    '/api/auth/login/mfa/verify',
    payload
  );
  return mapAuthResponse(response.status, response.data);
}

/**
 * Terminate the authenticated session identified by the caller.
 */
export async function logoutPlayer(sessionId: string): Promise<void> {
  await postJson('/api/auth/logout', {}, {
    'x-session-id': sessionId
  });
}
