/* Purpose: Verify UC-12 pre-match page wiring for selection load, retry handling, and save delegation. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSaveResultMock,
  createSelectionStateMock
} from '../../tests/prematchPowerupLoadoutMocks';

const {
  getPrematchPowerupSelectionStateMock,
  latestOnSaveLoadoutRef,
  savePrematchPowerupLoadoutMock
} = vi.hoisted(() => ({
  getPrematchPowerupSelectionStateMock: vi.fn(),
  latestOnSaveLoadoutRef: { current: null as null | ((selectedPowerupIds: string[]) => Promise<unknown>) },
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
    latestOnSaveLoadoutRef.current = onSaveLoadout;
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
    latestOnSaveLoadoutRef.current = null;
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

  it('refreshes selection state when the refresh button is clicked', async () => {
    const user = userEvent.setup();
    getPrematchPowerupSelectionStateMock
      .mockResolvedValueOnce(createSelectionStateMock())
      .mockResolvedValueOnce(createSelectionStateMock());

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

    await waitFor(() => {
      expect(screen.getByTestId('mock-powerup-loadout-picker')).toBeInTheDocument();
    });
    expect(getPrematchPowerupSelectionStateMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /refresh powerup options/i }));

    await waitFor(() => {
      expect(getPrematchPowerupSelectionStateMock).toHaveBeenCalledTimes(2);
    });
  });

  it('does not reload selection state when rerendered with a new session object containing the same identity values', async () => {
    getPrematchPowerupSelectionStateMock.mockResolvedValue(createSelectionStateMock());

    const { rerender } = render(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={{
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('mock-powerup-loadout-picker')).toBeInTheDocument();
    });
    expect(getPrematchPowerupSelectionStateMock).toHaveBeenCalledTimes(1);

    rerender(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={{
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(getPrematchPowerupSelectionStateMock).toHaveBeenCalledTimes(1);
    });
  });

  it('returns access-denied save results when session context is unavailable at save time', async () => {
    getPrematchPowerupSelectionStateMock.mockResolvedValue(createSelectionStateMock());

    const { rerender } = render(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={{
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('mock-powerup-loadout-picker')).toBeInTheDocument();
    });

    rerender(
      <PrematchPowerupLoadoutPage
        matchId="match-uc12"
        sessionContext={null}
      />
    );

    expect(latestOnSaveLoadoutRef.current).toBeTypeOf('function');
    await expect(latestOnSaveLoadoutRef.current?.(['powerup-double-down'])).resolves.toEqual({
      errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Join as a match participant to configure pre-match powerups.'
    });
    expect(savePrematchPowerupLoadoutMock).not.toHaveBeenCalled();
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

  it('shows an unavailable match id label when the incoming id is blank after trimming', () => {
    render(
      <PrematchPowerupLoadoutPage
        matchId="   "
        sessionContext={null}
      />
    );

    expect(screen.getByTestId('prematch-powerup-match-id')).toHaveTextContent('Match: Unavailable');
    expect(getPrematchPowerupSelectionStateMock).not.toHaveBeenCalled();
  });
});
