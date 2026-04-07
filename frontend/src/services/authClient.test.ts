/* Purpose: Verify the auth client maps login, MFA, and logout responses into UI state unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loginPlayer, logoutPlayer, verifyMfaChallenge } from './authClient';

describe('authClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps successful and MFA-required login responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accountId: 'account-1',
            previousSessionTerminated: false,
            role: 'registered_user',
            sessionId: 'session-1',
            sessionStatus: 'active',
            username: 'registered_user_one'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            mfaChallengeId: 'challenge-1',
            mfaMethod: 'one_time_code',
            mfaRequired: true
          }),
          { status: 202 }
        )
      );

    await expect(
      loginPlayer({
        email: 'player@example.com',
        password: 'StrongPass1'
      })
    ).resolves.toEqual({
      accountId: 'account-1',
      displacedSessionAt: null,
      kind: 'success',
      previousSessionTerminated: false,
      reasonCode: null,
      recommendedNextAction: null,
      role: 'registered_user',
      sessionId: 'session-1',
      sessionStatus: 'active',
      supportReference: null,
      username: 'registered_user_one'
    });

    await expect(
      loginPlayer({
        rememberMeToken: 'remember-token'
      })
    ).resolves.toEqual({
      kind: 'mfa_required',
      mfaChallengeId: 'challenge-1',
      mfaMethod: 'one_time_code',
      mfaRequired: true
    });
  });

  it('maps error branches for credentials, lockout, profile failures, and MFA flows', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVALID_CREDENTIALS',
            message: 'Nope.',
            remainingAttemptsBeforeLockout: 8
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'ACCOUNT_LOCKED',
            lockoutRemainingSeconds: 900,
            message: 'Locked.'
          }),
          { status: 423 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'REMEMBER_ME_REAUTH_REQUIRED',
            message: 'Please log in again.'
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_UNAVAILABLE',
            message: 'Profile unavailable.',
            missingRequiredGroups: ['progress'],
            requiredFieldGroups: {
              elo: true,
              identity: true,
              progress: false
            },
            retryCondition: 'requires_full_profile_availability',
            retryable: true
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            challengeStatus: 'pending',
            errorCode: 'MFA_INVALID_CODE',
            message: 'Bad code.',
            retryable: true
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'MFA_CHALLENGE_EXPIRED',
            message: 'Expired.'
          }),
          { status: 410 }
        )
      );

    await expect(loginPlayer({ email: 'a', password: 'b' })).resolves.toMatchObject({
      kind: 'invalid_credentials',
      remainingAttemptsBeforeLockout: 8
    });
    await expect(loginPlayer({ email: 'a', password: 'b' })).resolves.toMatchObject({
      kind: 'locked',
      lockoutRemainingSeconds: 900
    });
    await expect(loginPlayer({ rememberMeToken: 'expired' })).resolves.toMatchObject({
      kind: 'reauth_required'
    });
    await expect(loginPlayer({ email: 'a', password: 'b' })).resolves.toMatchObject({
      kind: 'profile_unavailable',
      missingRequiredGroups: ['progress']
    });
    await expect(
      verifyMfaChallenge({
        mfaChallengeId: 'challenge-1',
        oneTimeCode: '123456'
      })
    ).resolves.toMatchObject({
      challengeStatus: 'pending',
      kind: 'mfa_invalid'
    });
    await expect(
      verifyMfaChallenge({
        mfaChallengeId: 'challenge-1',
        oneTimeCode: '123456'
      })
    ).resolves.toMatchObject({
      kind: 'mfa_expired'
    });
  });

  it('submits logout requests with the session header', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 })
    );

    await logoutPlayer('session-1');

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', {
      body: JSON.stringify({}),
      headers: {
        'content-type': 'application/json',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });
  });

  it('uses documented fallback values when optional auth fields are omitted', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accountId: 'account-fallback'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({}), {
          status: 202
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'ACCOUNT_LOCKED',
            message: 'Locked.'
          }),
          { status: 423 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_UNAVAILABLE',
            message: 'Unavailable.'
          }),
          { status: 503 }
        )
      );

    await expect(loginPlayer({ email: 'fallback@example.com', password: 'StrongPass1' })).resolves.toEqual({
      accountId: 'account-fallback',
      displacedSessionAt: null,
      kind: 'success',
      previousSessionTerminated: false,
      reasonCode: null,
      recommendedNextAction: null,
      role: 'registered_user',
      sessionId: '',
      sessionStatus: 'active',
      supportReference: null,
      username: 'account-fallback'
    });
    await expect(loginPlayer({ rememberMeToken: 'missing-fields' })).resolves.toEqual({
      kind: 'mfa_required',
      mfaChallengeId: '',
      mfaMethod: 'one_time_code',
      mfaRequired: true
    });
    await expect(loginPlayer({ email: 'a', password: 'b' })).resolves.toMatchObject({
      kind: 'locked',
      lockoutRemainingSeconds: 0
    });
    await expect(loginPlayer({ email: 'a', password: 'b' })).resolves.toMatchObject({
      kind: 'profile_unavailable',
      missingRequiredGroups: []
    });
  });
});
