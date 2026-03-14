/* Purpose: Verify guest-session API responses map to the expected frontend guest flow states. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  endGuestSession,
  retryGuestSessionStart,
  startGuestSession
} from './guestSessionApiClient';

function mockJsonResponse(body: unknown, status: number) {
  return new Response(body ? JSON.stringify(body) : null, { status });
}

describe('guestSessionApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps guest start success, safe retry, creation failure, and throttled responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            gameSessionId: 'game-1',
            gameStatus: 'active',
            guestSessionId: 'guest-1',
            modeAccess: ['casual', 'ranked'],
            role: 'guest_user'
          },
          201
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'GAME_START_FAILED_INITIAL',
            guestSessionId: 'guest-2',
            guestSessionStatus: 'retry_pending',
            message: 'Retry from the guest entry point.',
            retryWindow: {
              allowedAttempts: 1,
              expiresInSeconds: 180,
              remainingAttempts: 1
            },
            safeRetryState: true
          },
          503
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'GUEST_SESSION_UNAVAILABLE',
            message: 'Guest play is unavailable right now.',
            retryable: true
          },
          503
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'GUEST_SESSION_THROTTLED',
            message: 'Please retry later.',
            retryAfterSeconds: 120
          },
          429
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'UNKNOWN',
            message: 'Unexpected.'
          },
          418
        )
      );

    await expect(startGuestSession({ mode: 'ranked' })).resolves.toEqual({
      gameSessionId: 'game-1',
      gameStatus: 'active',
      guestSessionId: 'guest-1',
      kind: 'success',
      modeAccess: ['casual', 'ranked'],
      role: 'guest_user'
    });

    await expect(startGuestSession({ mode: 'casual' })).resolves.toEqual({
      errorCode: 'GAME_START_FAILED_INITIAL',
      guestSessionId: 'guest-2',
      guestSessionStatus: 'retry_pending',
      kind: 'safe_retry',
      message: 'Retry from the guest entry point.',
      retryWindow: {
        allowedAttempts: 1,
        expiresInSeconds: 180,
        remainingAttempts: 1
      },
      safeRetryState: true
    });

    await expect(startGuestSession({ mode: 'practice' })).resolves.toEqual({
      errorCode: 'GUEST_SESSION_UNAVAILABLE',
      kind: 'creation_failure',
      message: 'Guest play is unavailable right now.',
      retryable: true
    });

    await expect(startGuestSession({ mode: 'private_lobby' })).resolves.toEqual({
      errorCode: 'GUEST_SESSION_THROTTLED',
      kind: 'throttled',
      message: 'Please retry later.',
      retryAfterSeconds: 120
    });

    await expect(startGuestSession({ mode: 'ranked' })).rejects.toThrow(
      /Unexpected guest start response/u
    );
  });

  it('maps guest retry success, retry failure, terminated states, and unexpected retry responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            gameSessionId: 'game-2',
            gameStatus: 'active',
            guestSessionId: 'guest-1'
          },
          200
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'GAME_START_FAILED',
            message: 'Retry failed.',
            retryable: false
          },
          503
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'GUEST_SESSION_TERMINATED',
            message: 'Start a new guest session.',
            requiresNewGuestStart: true
          },
          410
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'UNKNOWN',
            message: 'Unexpected.'
          },
          418
        )
      );

    await expect(retryGuestSessionStart('guest-1')).resolves.toEqual({
      gameSessionId: 'game-2',
      gameStatus: 'active',
      guestSessionId: 'guest-1',
      kind: 'success',
      modeAccess: [],
      role: 'guest_user'
    });

    await expect(retryGuestSessionStart('guest-2')).resolves.toEqual({
      errorCode: 'GAME_START_FAILED',
      kind: 'retry_failure',
      message: 'Retry failed.',
      retryable: false
    });

    await expect(retryGuestSessionStart('guest-3')).resolves.toEqual({
      errorCode: 'GUEST_SESSION_TERMINATED',
      kind: 'terminated',
      message: 'Start a new guest session.',
      requiresNewGuestStart: true
    });

    await expect(retryGuestSessionStart('guest-4')).rejects.toThrow(
      /Unexpected guest retry response/u
    );
  });

  it('maps guest end success and throws on unexpected delete responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse(null, 204)
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'UNKNOWN'
          },
          500
        )
      );

    await expect(endGuestSession('guest-1')).resolves.toEqual({
      kind: 'ended'
    });
    await expect(endGuestSession('guest-2')).rejects.toThrow(
      /Unexpected guest end response/u
    );
  });
});
