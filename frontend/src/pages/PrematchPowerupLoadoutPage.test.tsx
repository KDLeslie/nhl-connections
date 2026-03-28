/* Purpose: Verify UC-12 pre-match page wiring for selection load, retry handling, and save delegation. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSaveResultMock,
  createSelectionStateMock
} from '../../tests/prematchPowerupLoadoutMocks';

const { getPrematchPowerupSelectionStateMock, savePrematchPowerupLoadoutMock } = vi.hoisted(() => ({
  getPrematchPowerupSelectionStateMock: vi.fn(),
  savePrematchPowerupLoadoutMock: vi.fn()
}));

vi.mock('../services/prematchPowerupLoadoutService', () => ({
  getPrematchPowerupSelectionState: (...args: unknown[]) =>
    getPrematchPowerupSelectionStateMock(...args),
  savePrematchPowerupLoadout: (...args: unknown[]) => savePrematchPowerupLoadoutMock(...args)
}));

vi.mock('../components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker', () => ({
  PowerupLoadoutPicker({
    onSaveLoadout,
    selectionState
  }: {
    onSaveLoadout: (selectedPowerupIds: string[]) => Promise<unknown>;
    selectionState: { kind: string };
  }) {
    return (
      <section data-testid="mock-powerup-loadout-picker">
        <p data-testid="mock-powerup-loadout-picker-kind">{selectionState.kind}</p>
        <button
          onClick={() => {
            void onSaveLoadout(['powerup-double-down']);
          }}
          type="button"
        >
          Save Mock Loadout
        </button>
      </section>
    );
  }
}));

import { PrematchPowerupLoadoutPage } from './PrematchPowerupLoadoutPage';

describe('PrematchPowerupLoadoutPage', () => {
  beforeEach(() => {
    getPrematchPowerupSelectionStateMock.mockReset();
    savePrematchPowerupLoadoutMock.mockReset();
  });

  it('loads selection state and delegates saves through the UC-12 API client', async () => {
    const user = userEvent.setup();
    getPrematchPowerupSelectionStateMock.mockResolvedValue(createSelectionStateMock());
    savePrematchPowerupLoadoutMock.mockResolvedValue(createSaveResultMock());

    render(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={{
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(screen.getByTestId('prematch-powerup-loading')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('mock-powerup-loadout-picker')).toBeInTheDocument();
    });

    expect(getPrematchPowerupSelectionStateMock).toHaveBeenCalledWith({
      matchId: 'match-uc12',
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    await user.click(screen.getByRole('button', { name: /save mock loadout/i }));

    expect(savePrematchPowerupLoadoutMock).toHaveBeenCalledWith({
      matchId: 'match-uc12',
      selectedPowerupIds: ['powerup-double-down'],
      sessionContext: {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });
  });

  it('shows retry messaging when load fails and recovers on retry', async () => {
    const user = userEvent.setup();
    getPrematchPowerupSelectionStateMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(createSelectionStateMock());

    render(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={{
          guestSessionId: 'guest-1',
          participantId: 'participant-guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('prematch-powerup-load-error')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^retry$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('mock-powerup-loadout-picker')).toBeInTheDocument();
    });

    expect(getPrematchPowerupSelectionStateMock.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('shows a session-required message and skips API loading when no participant session is present', () => {
    render(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={null}
      />
    );

    expect(screen.getByTestId('prematch-powerup-session-required')).toBeInTheDocument();
    expect(getPrematchPowerupSelectionStateMock).not.toHaveBeenCalled();
  });
});
