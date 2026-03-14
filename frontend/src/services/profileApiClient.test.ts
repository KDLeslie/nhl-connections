/* Purpose: Verify profile summary and history API responses map to the expected frontend result unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getProfileHistory,
  getProfileSummary,
  type GuestProfileSessionContext,
  type RegisteredProfileSessionContext
} from './profileApiClient';

const guestSession: GuestProfileSessionContext = {
  guestSessionId: 'guest-1',
  playerType: 'guest_user'
};

const registeredSession: RegisteredProfileSessionContext = {
  playerType: 'registered_user',
  sessionId: 'session-1'
};

describe('profileApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps registered, guest, partial, denied, and unavailable summary responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            autoRefreshEnabled: false,
            eloRating: 1400,
            losses: 2,
            playerType: 'registered_user',
            recentGames: [],
            snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
            wins: 8
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            autoRefreshEnabled: false,
            eloRating: 1000,
            losses: 0,
            playerType: 'guest_user',
            recentGames: [],
            snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
            wins: 0
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            availableData: {
              eloRating: 1200
            },
            message: 'Some profile details are currently unavailable.',
            missingFields: ['recentGames'],
            playerType: 'registered_user',
            snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
          }),
          { status: 206 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
            message: 'Please log in again.',
            recoveryAction: 'relogin'
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_UNAVAILABLE',
            message: 'Profile unavailable.',
            retryHint: 'refresh_or_revisit_profile',
            retryable: true
          }),
          { status: 503 }
        )
      );

    await expect(getProfileSummary(registeredSession)).resolves.toMatchObject({
      kind: 'summary',
      playerType: 'registered_user'
    });
    await expect(getProfileSummary(guestSession)).resolves.toMatchObject({
      kind: 'summary',
      playerType: 'guest_user'
    });
    await expect(getProfileSummary(registeredSession)).resolves.toMatchObject({
      kind: 'partial',
      missingFields: ['recentGames']
    });
    await expect(getProfileSummary(registeredSession)).resolves.toMatchObject({
      kind: 'access_denied',
      recoveryAction: 'relogin'
    });
    await expect(getProfileSummary(registeredSession)).resolves.toMatchObject({
      kind: 'unavailable',
      retryable: true
    });
  });

  it('maps history success, forbidden, denied, unavailable, and unexpected responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accountId: 'account-1',
            games: [],
            retrievedAt: '2026-03-14T12:00:00.000Z'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_HISTORY_REGISTERED_ONLY',
            message: 'Registered only.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
            message: 'Please log in again.',
            recoveryAction: 'relogin'
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PROFILE_UNAVAILABLE',
            message: 'History unavailable.',
            retryHint: 'refresh_or_revisit_profile',
            retryable: true
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'nope' }), {
          status: 418
        })
      );

    await expect(getProfileHistory(registeredSession)).resolves.toMatchObject({
      kind: 'history'
    });
    await expect(getProfileHistory(registeredSession)).resolves.toMatchObject({
      kind: 'history_forbidden'
    });
    await expect(getProfileHistory(registeredSession)).resolves.toMatchObject({
      kind: 'access_denied'
    });
    await expect(getProfileHistory(registeredSession)).resolves.toMatchObject({
      kind: 'unavailable'
    });
    await expect(getProfileHistory(registeredSession)).rejects.toThrow(
      /Unexpected profile history response/u
    );
  });

  it('throws on unexpected summary responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'nope' }), {
        status: 418
      })
    );

    await expect(getProfileSummary(registeredSession)).rejects.toThrow(
      /Unexpected profile summary response/u
    );
  });
});
