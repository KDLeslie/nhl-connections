/* Purpose: Verify UC-13 store behavior for loading, activation outcomes, realtime stale-version handling, and resync flows. */
import { describe, expect, it, vi } from 'vitest';
import { createMatchPowerupStore } from './matchPowerupStore';
import {
  createAcceptedActivationResponse,
  createMatchPowerupListResponse,
  createRejectedTargetResponse,
  createResyncResponse,
  registeredMatchSession
} from '../../tests/matchPowerupMocks';

describe('matchPowerupStore', () => {
  it('loads powerups, activates accepted requests, and refreshes the list', async () => {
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
      data: createAcceptedActivationResponse(),
      kind: 'accepted',
      status: 202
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
    expect(store.getState().lastActivationOutcome).toBe('accepted');
  });

  it('surfaces rejected-target responses and keeps selected target requirements intact', async () => {
    const loadPowerups = vi.fn().mockResolvedValue({
      data: createMatchPowerupListResponse(),
      kind: 'loaded',
      status: 200
    });

    const activatePowerup = vi.fn().mockResolvedValue({
      data: createRejectedTargetResponse(),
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
    store.selectPowerup('powerup-target-lock');
    store.selectTargetParticipant('invalid-target');
    await store.activateSelectedPowerup({
      matchId: 'match-uc13'
    });

    expect(store.getState().lastActivationOutcome).toBe('rejected_target');
    expect(store.getState().banner).toMatchObject({
      tone: 'error'
    });
  });

  it('drops stale realtime versions, applies fresh versions, and processes participant-targeted rejection events', () => {
    const store = createMatchPowerupStore();

    store.applyRealtimeEvent({
      eventType: 'powerup_state_applied',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-28T18:00:01.000Z',
        effectSummary: 'Applied version one.',
        matchId: 'match-uc13',
        state: {},
        stateVersion: 1,
        triggeringPowerupId: 'powerup-momentum'
      }
    });
    store.applyRealtimeEvent({
      eventType: 'powerup_state_applied',
      payload: {
        affectedParticipantIds: ['account:registered-1'],
        dispatchedAt: '2026-03-28T18:00:02.000Z',
        effectSummary: 'Stale event.',
        matchId: 'match-uc13',
        state: {},
        stateVersion: 1,
        triggeringPowerupId: 'powerup-momentum'
      }
    });

    expect(store.getState().stateVersion).toBe(1);
    expect(store.getState().staleVersionDrops).toBe(1);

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
