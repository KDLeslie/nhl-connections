/* Purpose: Verify UC-12 pre-match API client mapping for selection-state, save, retry, lock, denied, and unexpected responses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getPrematchPowerupSelectionState,
  savePrematchPowerupLoadout
} from './prematchPowerupLoadoutService';

describe('prematchPowerupLoadoutService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps GET selection-state success and temporary-unavailable responses for registered and guest headers', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            currentConfirmedLoadout: null,
            currentSavedLoadoutMessage: 'No loadout is currently saved.',
            defaultAtMatchStartIfUnconfirmed: 'no_powerups',
            matchId: 'match-uc12',
            powerupOptions: [],
            selectionDataState: 'available',
            selectionLimit: 2,
            setupWindowState: 'open'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            confirmationAllowed: false,
            currentConfirmedLoadout: null,
            matchId: 'match-uc12',
            playerMessage: 'Selection data is temporarily unavailable.',
            selectionDataState: 'temporarily_unavailable',
            setupWindowState: 'open'
          }),
          { status: 503 }
        )
      );

    await expect(
      getPrematchPowerupSelectionState({
        matchId: 'match-uc12',
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toMatchObject({
      kind: 'selection_state',
      selectionDataState: 'available'
    });

    await expect(
      getPrematchPowerupSelectionState({
        matchId: 'match-uc12',
        sessionContext: {
          guestSessionId: 'guest-1',
          participantId: 'guest:participant-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'selection_data_unavailable',
      selectionDataState: 'temporarily_unavailable'
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-uc12/pre-match/powerups',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'participant-1',
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-uc12/pre-match/powerups',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-1',
          'x-match-participant-id': 'guest:participant-1',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('maps GET access-denied and throws for unexpected selection-state responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
            message: 'Forbidden.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      getPrematchPowerupSelectionState({
        matchId: 'match-uc12',
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toMatchObject({
      errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
      kind: 'access_denied',
      message: 'Forbidden.'
    });

    await expect(
      getPrematchPowerupSelectionState({
        matchId: 'match-uc12',
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).rejects.toThrow(/Unexpected pre-match selection response/i);
  });

  it('falls back to default access-denied values when GET error payload fields are not strings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errorCode: 42,
          message: { detail: 'not-a-string' }
        }),
        { status: 401 }
      )
    );

    await expect(
      getPrematchPowerupSelectionState({
        matchId: 'match-uc12',
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toMatchObject({
      errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Pre-match powerup loadout access is currently unavailable.'
    });
  });

  it('handles empty GET error bodies by defaulting to access-denied fallback values', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 401 }));

    await expect(
      getPrematchPowerupSelectionState({
        matchId: 'match-uc12',
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toMatchObject({
      errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Pre-match powerup loadout access is currently unavailable.'
    });
  });

  it('maps save confirmed, invalid, manual retry, selection unavailable, and locked responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            activeSavedChoice: true,
            confirmationMessage: 'Loadout confirmed and saved.',
            confirmedAt: '2026-03-27T18:10:00.000Z',
            isIntentionalEmpty: false,
            loadoutId: 'loadout-1',
            replacedPreviousLoadout: false,
            saveStatus: 'confirmed',
            selectedPowerupIds: ['powerup-double-down'],
            selectionCount: 1
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: null,
            invalidPowerupIds: ['powerup-time-warp'],
            reasonCode: 'contains_mode_ineligible',
            saveStatus: 'rejected_invalid_loadout',
            selectionLimit: 2,
            warningMessage: 'Invalid.'
          }),
          { status: 422 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            automaticRetryCount: 1,
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: null,
            currentConfirmedLoadoutRetained: false,
            manualRetryAcceptsEditedSelection: true,
            nextStep: 'retry_manually',
            playerMessage: 'Retry manually.',
            saveStatus: 'manual_retry_required'
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: null,
            playerMessage: 'Selection data is unavailable.',
            saveStatus: 'selection_data_unavailable'
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: null,
            matchStartLoadoutStatus: 'no_loadout',
            nextStep: 'proceed_to_match_state',
            playerMessage: 'Locked.',
            saveStatus: 'setup_window_locked'
          }),
          { status: 409 }
        )
      );

    const payload = {
      matchId: 'match-uc12',
      selectedPowerupIds: ['powerup-double-down'],
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user' as const,
        sessionId: 'session-1'
      }
    };

    await expect(savePrematchPowerupLoadout(payload)).resolves.toMatchObject({
      kind: 'confirmed',
      saveStatus: 'confirmed'
    });
    await expect(savePrematchPowerupLoadout(payload)).resolves.toMatchObject({
      kind: 'rejected_invalid_loadout',
      saveStatus: 'rejected_invalid_loadout'
    });
    await expect(savePrematchPowerupLoadout(payload)).resolves.toMatchObject({
      kind: 'manual_retry_required',
      saveStatus: 'manual_retry_required'
    });
    await expect(savePrematchPowerupLoadout(payload)).resolves.toMatchObject({
      kind: 'selection_data_unavailable',
      saveStatus: 'selection_data_unavailable'
    });
    await expect(savePrematchPowerupLoadout(payload)).resolves.toMatchObject({
      kind: 'setup_window_locked',
      saveStatus: 'setup_window_locked'
    });
  });

  it('maps save access-denied and throws for unexpected save responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
            message: 'Forbidden.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    const payload = {
      matchId: 'match-uc12',
      selectedPowerupIds: ['powerup-double-down'],
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user' as const,
        sessionId: 'session-1'
      }
    };

    await expect(savePrematchPowerupLoadout(payload)).resolves.toMatchObject({
      errorCode: 'PREMATCH_PARTICIPANT_FORBIDDEN',
      kind: 'access_denied'
    });
    await expect(savePrematchPowerupLoadout(payload)).rejects.toThrow(
      /Unexpected pre-match save response/i
    );
  });

  it('falls back to default access-denied values when save error payload fields are not strings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errorCode: null,
          message: ['not-a-string']
        }),
        { status: 404 }
      )
    );

    await expect(
      savePrematchPowerupLoadout({
        matchId: 'match-uc12',
        selectedPowerupIds: ['powerup-double-down'],
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toMatchObject({
      errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Pre-match powerup loadout access is currently unavailable.'
    });
  });
});
