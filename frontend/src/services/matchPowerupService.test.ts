/* Purpose: Verify UC-14 powerup API client mapping for list, activation, and resync responses and headers. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activateMatchPowerup,
  getMatchPowerupOptions,
  resyncMatchPowerups
} from './matchPowerupService';
import {
  createConsumedActivationResponse,
  createMatchPowerupListResponse,
  createRejectedApplyValidationResponse,
  createResyncResponse,
  guestMatchSession,
  registeredMatchSession
} from '../../tests/matchPowerupMocks';

describe('matchPowerupService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps list success for registered and guest contexts with participant-scoped headers', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify(createMatchPowerupListResponse()), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(createMatchPowerupListResponse()), { status: 200 }));

    await expect(
      getMatchPowerupOptions({
        matchId: 'match-uc13',
        sessionContext: registeredMatchSession
      })
    ).resolves.toMatchObject({
      kind: 'loaded',
      status: 200
    });

    await expect(
      getMatchPowerupOptions({
        matchId: 'match-uc13',
        sessionContext: guestMatchSession
      })
    ).resolves.toMatchObject({
      kind: 'loaded',
      status: 200
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-uc13/powerups',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'account:registered-1',
          'x-session-id': 'session-registered-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-uc13/powerups',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-session-1',
          'x-match-participant-id': 'guest:guest-session-1',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('maps consumed and rejected activation responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify(createConsumedActivationResponse()), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(createRejectedApplyValidationResponse()), { status: 422 }));

    await expect(
      activateMatchPowerup({
        matchId: 'match-uc13',
        powerupId: 'powerup-momentum',
        sessionContext: registeredMatchSession
      })
    ).resolves.toMatchObject({
      data: {
        outcome: 'consumed'
      },
      kind: 'consumed'
    });

    await expect(
      activateMatchPowerup({
        matchId: 'match-uc13',
        powerupId: 'powerup-target-lock',
        sessionContext: registeredMatchSession,
        target: {
          participantId: 'invalid-target'
        }
      })
    ).resolves.toMatchObject({
      data: {
        outcome: 'rejected_apply_validation'
      },
      kind: 'rejected'
    });
  });

  it('maps resync success and error fallbacks', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify(createResyncResponse()), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
            message: 'Forbidden.'
          }),
          { status: 403 }
        )
      );

    await expect(
      resyncMatchPowerups({
        matchId: 'match-uc13',
        sessionContext: registeredMatchSession
      })
    ).resolves.toMatchObject({
      kind: 'resynced',
      status: 200
    });

    await expect(
      resyncMatchPowerups({
        matchId: 'match-uc13',
        sessionContext: registeredMatchSession
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
      kind: 'error',
      status: 403
    });
  });
});
