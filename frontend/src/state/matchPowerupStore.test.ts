/* Purpose: Verify UC-14 store behavior for loading, consumed/rejected outcomes, realtime stale-version handling, and resync flows. */
import { describe, expect, it, vi } from 'vitest';
import { createMatchPowerupStore } from './matchPowerupStore';
import {
  createConsumedActivationResponse,
  createMatchPowerupListResponse,
  createRejectedApplyValidationResponse,
  createResyncResponse,
  registeredMatchSession
} from '../../tests/matchPowerupMocks';

describe('matchPowerupStore', () => {
  it('does not overwrite list-teams history from generic list responses', async () => {
    const loadResponse = createMatchPowerupListResponse();
    loadResponse.listTeamsResult = {
      currentPlayerDisplayName: 'Connor McDavid',
      currentPlayerId: 'mcdavidco01',
      generatedAt: '2026-03-29T18:00:00.000Z',
      teams: [
        {
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        },
        {
          seasonLabel: '2014-2015',
          teamDisplayName: null,
          teamId: 'AAA-EDM'
        }
      ]
    };

    const store = createMatchPowerupStore({
      activatePowerup: vi.fn(),
      loadPowerups: vi.fn().mockResolvedValue({
        data: loadResponse,
        kind: 'loaded',
        status: 200
      }),
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });

    expect(store.getState().listTeamsResult).toBeNull();
    expect(store.getState().blockTargetCatalog).toMatchObject({
      teamOptions: ['Edmonton Oilers', 'Prince Albert Raiders'],
      yearOptions: ['2026', '2025', '2014']
    });
  });

  it('loads powerups, activates consumed requests, and refreshes the list', async () => {
    const loadPowerups = vi
      .fn()
      .mockResolvedValueOnce({
        data: createMatchPowerupListResponse(),
        kind: 'loaded',
        status: 200
      })
      .mockResolvedValueOnce({
        data: createMatchPowerupListResponse(),
        kind: 'loaded',
        status: 200
      });

    const activatePowerup = vi.fn().mockResolvedValue({
      data: createConsumedActivationResponse(),
      kind: 'consumed',
      status: 200
    });

    const store = createMatchPowerupStore({
      activatePowerup,
      loadPowerups,
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });

    store.selectPowerup('powerup-momentum');
    await store.activateSelectedPowerup({
      matchId: 'match-uc13'
    });

    expect(activatePowerup).toHaveBeenCalledWith(
      expect.objectContaining({
        powerupId: 'powerup-momentum'
      })
    );
    expect(loadPowerups).toHaveBeenCalledTimes(2);
    expect(store.getState().lastActivationOutcome).toBe('consumed');
  });

  it('stores List Teams payload details from consumed, realtime, and resync updates', async () => {
    const listTeamsResponse = createMatchPowerupListResponse();
    listTeamsResponse.powerups = [
      {
        availabilityState: 'usable',
        displayName: 'List Teams',
        lastOutcome: 'none',
        lastUpdatedAt: '2026-03-28T18:00:00.000Z',
        powerupId: 'list_teams',
        remainingUses: 1,
        requiresGraphValidation: false,
        requiresTarget: false,
        timingWindowType: 'default_active_turn'
      }
    ];

    const loadPowerups = vi.fn().mockResolvedValue({
      data: listTeamsResponse,
      kind: 'loaded',
      status: 200
    });
    const activatePowerup = vi.fn().mockResolvedValue({
      data: {
        activationRequestId: 'activation-list-teams-1',
        listTeamsResult: {
          currentPlayerDisplayName: 'Connor McDavid',
          currentPlayerId: 'mcdavidco01',
          generatedAt: '2026-03-29T18:00:00.000Z',
          teams: [
            {
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            }
          ]
        },
        matchId: 'match-uc13',
        message: 'Powerup use finalized and consumed. Remaining uses: 0.',
        outcome: 'consumed' as const,
        participantId: registeredMatchSession.participantId,
        powerupId: 'list_teams',
        remainingUsesAfter: 0,
        stateVersion: 1
      },
      kind: 'consumed',
      status: 200
    });
    const resyncPowerups = vi.fn().mockResolvedValue({
      data: {
        includesMissedEventReplay: false,
        matchId: 'match-uc13',
        participantId: registeredMatchSession.participantId,
        resyncSource: 'latest_authoritative_snapshot',
        state: {
          lastPowerupActivation: {
            listTeamsResult: {
              currentPlayerDisplayName: 'Leon Draisaitl',
              currentPlayerId: 'draisle01',
              generatedAt: '2026-03-29T18:00:20.000Z',
              teams: [
                {
                  seasonLabel: '2024-2025',
                  teamDisplayName: 'Edmonton Oilers',
                  teamId: '22'
                },
                {
                  seasonLabel: '2012-2013',
                  teamDisplayName: 'Prince Albert Raiders',
                  teamId: 'WHL-PAR'
                }
              ]
            }
          }
        },
        stateVersion: 2
      },
      kind: 'resynced',
      status: 200
    });

    const store = createMatchPowerupStore({
      activatePowerup,
      loadPowerups,
      resyncPowerups
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });
    store.selectPowerup('list_teams');
    await store.activateSelectedPowerup({
      matchId: 'match-uc13'
    });

    expect(store.getState().listTeamsResult).toMatchObject({
      currentPlayerDisplayName: 'Connor McDavid',
      currentPlayerId: 'mcdavidco01',
      teams: [{ seasonLabel: '2025-2026', teamId: '22' }]
    });

    store.applyRealtimeEvent({
      eventType: 'powerup_state_applied',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-29T18:00:10.000Z',
        effectSummary: 'Show teams.',
        matchId: 'match-uc13',
        state: {
          lastPowerupActivation: {
            listTeamsResult: {
              currentPlayerDisplayName: 'Connor McDavid',
              currentPlayerId: 'mcdavidco01',
              generatedAt: '2026-03-29T18:00:10.000Z',
              teams: [
                {
                  seasonLabel: '2025-2026',
                  teamDisplayName: 'Edmonton Oilers',
                  teamId: '22'
                },
                {
                  seasonLabel: '2014-2015',
                  teamDisplayName: null,
                  teamId: 'AAA-EDM'
                }
              ]
            }
          }
        },
        stateVersion: 2,
        triggeringPowerupId: 'list_teams'
      }
    });

    expect(store.getState().listTeamsResult).toMatchObject({
      currentPlayerDisplayName: 'Connor McDavid',
      teams: [
        { seasonLabel: '2025-2026', teamId: '22' },
        { seasonLabel: '2014-2015', teamId: 'AAA-EDM' }
      ]
    });

    await store.resync({
      matchId: 'match-uc13'
    });
    expect(store.getState().listTeamsResult).toMatchObject({
      currentPlayerDisplayName: 'Leon Draisaitl',
      currentPlayerId: 'draisle01',
      teams: [
        { seasonLabel: '2024-2025', teamId: '22' },
        { seasonLabel: '2012-2013', teamId: 'WHL-PAR' }
      ]
    });
  });

  it('keeps the activated List Teams result during later turn-sync powerup loads', async () => {
    const firstLoad = createMatchPowerupListResponse();
    const secondLoad = createMatchPowerupListResponse();
    secondLoad.listTeamsResult = {
      currentPlayerDisplayName: 'Leon Draisaitl',
      currentPlayerId: 'draisle01',
      generatedAt: '2026-03-29T18:00:20.000Z',
      teams: [
        {
          seasonLabel: '2024-2025',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        }
      ]
    };

    const loadPowerups = vi
      .fn()
      .mockResolvedValueOnce({
        data: firstLoad,
        kind: 'loaded',
        status: 200
      })
      .mockResolvedValue({
        data: secondLoad,
        kind: 'loaded',
        status: 200
      });

    const store = createMatchPowerupStore({
      activatePowerup: vi.fn(),
      loadPowerups,
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });
    store.applyRealtimeEvent({
      eventType: 'powerup_state_applied',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-29T18:00:10.000Z',
        effectSummary: 'Show teams.',
        matchId: 'match-uc13',
        state: {
          lastPowerupActivation: {
            activatedByParticipantId: 'account:registered-1',
            listTeamsResult: {
              currentPlayerDisplayName: 'Connor McDavid',
              currentPlayerId: 'mcdavidco01',
              generatedAt: '2026-03-29T18:00:10.000Z',
              teams: [
                {
                  seasonLabel: '2025-2026',
                  teamDisplayName: 'Edmonton Oilers',
                  teamId: '22'
                }
              ]
            }
          }
        },
        stateVersion: 1,
        triggeringPowerupId: 'list_teams'
      }
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });

    expect(store.getState().listTeamsResult).toMatchObject({
      currentPlayerDisplayName: 'Connor McDavid',
      currentPlayerId: 'mcdavidco01',
      teams: [{ seasonLabel: '2025-2026', teamId: '22' }]
    });
  });

  it('does not store another participant list-teams result from realtime or resync snapshots', async () => {
    const loadPowerups = vi.fn().mockResolvedValue({
      data: createMatchPowerupListResponse(),
      kind: 'loaded',
      status: 200
    });
    const resyncPowerups = vi.fn().mockResolvedValue({
      data: {
        includesMissedEventReplay: false,
        matchId: 'match-uc13',
        participantId: registeredMatchSession.participantId,
        resyncSource: 'latest_authoritative_snapshot',
        state: {
          lastPowerupActivation: {
            activatedByParticipantId: 'account:registered-2',
            listTeamsResult: {
              currentPlayerDisplayName: 'Nick Paul',
              currentPlayerId: 'paulni01',
              generatedAt: '2026-03-29T18:00:20.000Z',
              teams: [
                {
                  seasonLabel: '2023-2024',
                  teamDisplayName: 'Tampa Bay Lightning',
                  teamId: '14'
                }
              ]
            }
          }
        },
        stateVersion: 2
      },
      kind: 'resynced',
      status: 200
    });

    const store = createMatchPowerupStore({
      activatePowerup: vi.fn(),
      loadPowerups,
      resyncPowerups
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });

    store.applyRealtimeEvent({
      eventType: 'powerup_consumed',
      payload: {
        affectedParticipantIds: ['account:registered-1', 'account:registered-2'],
        dispatchedAt: '2026-03-29T18:00:10.000Z',
        matchId: 'match-uc13',
        matchLogEntryId: 'powerup-log-1',
        participantId: 'account:registered-2',
        powerupId: 'list_teams',
        remainingUsesAfter: 0,
        state: {
          lastPowerupActivation: {
            activatedByParticipantId: 'account:registered-2',
            listTeamsResult: {
              currentPlayerDisplayName: 'Nick Paul',
              currentPlayerId: 'paulni01',
              generatedAt: '2026-03-29T18:00:10.000Z',
              teams: [
                {
                  seasonLabel: '2023-2024',
                  teamDisplayName: 'Tampa Bay Lightning',
                  teamId: '14'
                }
              ]
            }
          }
        },
        stateVersion: 1
      }
    });

    expect(store.getState().listTeamsResult).toBeNull();

    await store.resync({
      matchId: 'match-uc13'
    });

    expect(store.getState().listTeamsResult).toBeNull();
  });

  it('surfaces rejected apply-validation responses and keeps current inventory state unchanged', async () => {
    const loadPowerups = vi.fn().mockResolvedValue({
      data: createMatchPowerupListResponse(),
      kind: 'loaded',
      status: 200
    });

    const activatePowerup = vi.fn().mockResolvedValue({
      data: createRejectedApplyValidationResponse(),
      kind: 'rejected',
      status: 422
    });

    const store = createMatchPowerupStore({
      activatePowerup,
      loadPowerups,
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });
    store.selectPowerup('powerup-momentum');
    await store.activateSelectedPowerup({
      matchId: 'match-uc13'
    });

    expect(store.getState().lastActivationOutcome).toBe('rejected_apply_validation');
    expect(store.getState().banner).toMatchObject({
      tone: 'error'
    });
  });

  it('encodes block powerup targets as team/year criteria instead of participant ids', async () => {
    const loadResponse = createMatchPowerupListResponse();
    loadResponse.powerups = [
      {
        availabilityState: 'usable',
        displayName: 'Block',
        lastOutcome: 'none',
        lastUpdatedAt: '2026-03-28T18:00:00.000Z',
        powerupId: 'block',
        remainingUses: 1,
        requiresGraphValidation: false,
        requiresTarget: true,
        timingWindowType: 'custom_powerup_window'
      }
    ];

    const loadPowerups = vi
      .fn()
      .mockResolvedValueOnce({
        data: loadResponse,
        kind: 'loaded',
        status: 200
      })
      .mockResolvedValueOnce({
        data: loadResponse,
        kind: 'loaded',
        status: 200
      });
    const activatePowerup = vi.fn().mockResolvedValue({
      data: {
        activationRequestId: 'activation-block-1',
        matchId: 'match-uc13',
        matchLogEntryId: 'powerup-log-block-1',
        message: 'Powerup use finalized and consumed. Remaining uses: 0.',
        outcome: 'consumed' as const,
        participantId: registeredMatchSession.participantId,
        powerupId: 'block',
        remainingUsesAfter: 0,
        stateVersion: 1
      },
      kind: 'consumed',
      status: 200
    });

    const store = createMatchPowerupStore({
      activatePowerup,
      loadPowerups,
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });
    store.selectPowerup('block');
    store.selectTargetParticipant('team:Edmonton Oilers');
    await store.activateSelectedPowerup({
      matchId: 'match-uc13'
    });

    expect(activatePowerup).toHaveBeenCalledWith(
      expect.objectContaining({
        powerupId: 'block',
        target: {
          criterionType: 'team',
          criterionValue: 'Edmonton Oilers'
        }
      })
    );
  });

  it('preserves a prepared block target across powerup reloads', async () => {
    const loadResponse = createMatchPowerupListResponse();
    loadResponse.powerups = [
      {
        availabilityState: 'timing_blocked',
        displayName: 'Block',
        lastOutcome: 'none',
        lastUpdatedAt: '2026-03-28T18:00:00.000Z',
        powerupId: 'block',
        remainingUses: 1,
        requiresGraphValidation: false,
        requiresTarget: true,
        timingWindowType: 'custom_powerup_window'
      }
    ];

    const loadPowerups = vi.fn().mockResolvedValue({
      data: loadResponse,
      kind: 'loaded',
      status: 200
    });

    const store = createMatchPowerupStore({
      activatePowerup: vi.fn(),
      loadPowerups,
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });
    store.selectPowerup('block');
    store.selectTargetParticipant('year:2025');

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });

    expect(store.getState().selectedPowerupId).toBe('block');
    expect(store.getState().selectedTargetParticipantId).toBe('year:2025');
  });

  it('refreshes powerup availability after realtime consumption updates', async () => {
    const initialResponse = createMatchPowerupListResponse();
    const refreshedResponse = createMatchPowerupListResponse();
    refreshedResponse.powerups = refreshedResponse.powerups.map((powerup) =>
      powerup.powerupId === 'powerup-momentum'
        ? {
            ...powerup,
            availabilityState: 'timing_blocked',
            remainingUses: 0
          }
        : powerup
    );

    const loadPowerups = vi
      .fn()
      .mockResolvedValueOnce({
        data: initialResponse,
        kind: 'loaded',
        status: 200
      })
      .mockResolvedValueOnce({
        data: refreshedResponse,
        kind: 'loaded',
        status: 200
      });

    const store = createMatchPowerupStore({
      activatePowerup: vi.fn(),
      loadPowerups,
      resyncPowerups: vi.fn()
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });

    store.applyRealtimeEvent({
      eventType: 'powerup_consumed',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-28T18:00:01.000Z',
        matchId: 'match-uc13',
        matchLogEntryId: 'powerup-log-1',
        participantId: 'account:registered-1',
        powerupId: 'powerup-momentum',
        remainingUsesAfter: 0,
        state: {},
        stateVersion: 1
      }
    });

    await vi.waitFor(() => {
      expect(loadPowerups).toHaveBeenCalledTimes(2);
    });

    expect(store.getState().powerups[0]).toMatchObject({
      availabilityState: 'timing_blocked',
      powerupId: 'powerup-momentum',
      remainingUses: 0
    });
  });

  it('drops stale realtime versions, applies consumed/rollback updates, and processes participant-targeted rejections', () => {
    const store = createMatchPowerupStore();

    store.applyRealtimeEvent({
      eventType: 'powerup_consumed',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-28T18:00:01.000Z',
        matchId: 'match-uc13',
        matchLogEntryId: 'powerup-log-1',
        participantId: 'account:registered-1',
        powerupId: 'powerup-momentum',
        remainingUsesAfter: 0,
        state: {},
        stateVersion: 1
      }
    });
    store.applyRealtimeEvent({
      eventType: 'powerup_consumed',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-28T18:00:02.000Z',
        matchId: 'match-uc13',
        matchLogEntryId: 'powerup-log-1',
        participantId: 'account:registered-1',
        powerupId: 'powerup-momentum',
        remainingUsesAfter: 0,
        state: {},
        stateVersion: 1
      }
    });

    expect(store.getState().stateVersion).toBe(1);
    expect(store.getState().staleVersionDrops).toBe(1);

    store.applyRealtimeEvent({
      eventType: 'powerup_consumption_rolled_back',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-28T18:00:03.000Z',
        matchId: 'match-uc13',
        message: 'Powerup effect was rolled back.',
        participantId: 'account:registered-1',
        powerupId: 'powerup-momentum',
        recoveryAction: 'rollback_effect',
        remainingUsesCurrent: 1,
        state: {},
        stateVersion: 2
      }
    });

    expect(store.getState().lastActivationOutcome).toBe('rolled_back_after_failure');

    store.applyRealtimeEvent({
      eventType: 'powerup_activation_rejected',
      payload: {
        activationRequestId: 'activation-2',
        matchId: 'match-uc13',
        message: 'Another valid activation was accepted first.',
        outcome: 'rejected_conflict',
        recipientParticipantIds: []
      }
    });

    expect(store.getState().lastActivationOutcome).toBe('rejected_conflict');
  });

  it('resyncs and records latest snapshot version', async () => {
    const resyncPowerups = vi.fn().mockResolvedValue({
      data: createResyncResponse(),
      kind: 'resynced',
      status: 200
    });

    const store = createMatchPowerupStore({
      activatePowerup: vi.fn(),
      loadPowerups: vi.fn().mockResolvedValue({
        data: createMatchPowerupListResponse(),
        kind: 'loaded',
        status: 200
      }),
      resyncPowerups
    });

    await store.load({
      matchId: 'match-uc13',
      session: registeredMatchSession
    });
    await store.resync({
      matchId: 'match-uc13'
    });

    expect(resyncPowerups).toHaveBeenCalledTimes(1);
    expect(store.getState().stateVersion).toBe(3);
    expect(store.getState().banner).toMatchObject({
      tone: 'info'
    });
  });
});
