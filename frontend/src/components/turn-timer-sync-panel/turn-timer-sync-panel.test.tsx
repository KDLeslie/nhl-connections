/* Purpose: Verify the UC-42 turn timer sync panel renders synchronized, resyncing, and disconnected states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TurnTimerSyncPanel } from './turn-timer-sync-panel';

describe('TurnTimerSyncPanel', () => {
  it('renders synchronized turn owner and rounded timer copy', () => {
    render(
      <TurnTimerSyncPanel
        state={{
          connectionState: 'connected',
          syncState: 'in_sync',
          timerRemainingMs: 19500,
          turnOwnerId: 'player-1'
        }}
      />
    );

    expect(screen.getByTestId('turn-timer-sync-owner')).toHaveTextContent(/player-1/i);
    expect(screen.getByTestId('turn-timer-sync-timer')).toHaveTextContent('20s remaining');
    expect(screen.getByTestId('turn-timer-sync-status')).toHaveTextContent(/synchronized/i);
  });

  it('renders resyncing and disconnected sync messaging branches', () => {
    const { rerender } = render(
      <TurnTimerSyncPanel
        state={{
          connectionState: 'reconnecting',
          syncState: 'resyncing',
          timerRemainingMs: 5000,
          turnOwnerId: 'player-2'
        }}
      />
    );
    expect(screen.getByTestId('turn-timer-sync-status')).toHaveTextContent(/resynchronizing/i);

    rerender(
      <TurnTimerSyncPanel
        state={{
          connectionState: 'disconnected',
          syncState: 'disconnected_sync_lost',
          timerRemainingMs: -100,
          turnOwnerId: null
        }}
      />
    );
    expect(screen.getByTestId('turn-timer-sync-owner')).toHaveTextContent(/waiting for authoritative sync/i);
    expect(screen.getByTestId('turn-timer-sync-timer')).toHaveTextContent('0s remaining');
    expect(screen.getByTestId('turn-timer-sync-status')).toHaveTextContent(/unavailable until reconnect or rejoin/i);
  });
});
