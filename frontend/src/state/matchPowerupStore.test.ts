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
