/* Purpose: Verify TurnIndicator resyncing and failed-resync rendering paths including retry actions. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TurnIndicator } from './TurnIndicator';
import type { TurnIndicatorState } from '../../types/turnIndicator';

function createState(overrides: Partial<TurnIndicatorState> = {}): TurnIndicatorState {
  return {
    activePlayerAvatar: null,
    activePlayerId: '8477934',
    activePlayerName: 'Leon Draisaitl',
    errorMessage: null,
    isPaused: false,
    isSpectator: false,
    matchId: 'match-1',
    participants: [],
    remainingMs: 15_000,
    resyncState: 'idle',
    serverTimestamp: '2026-03-20T18:00:15.000Z',
    statusMessage: null,
    turnId: 'turn-3',
    ...overrides
  };
}

describe('TurnIndicator resync state', () => {
  it('shows resyncing copy while resync is in progress', () => {
    render(
      <TurnIndicator
        state={createState({
          resyncState: 'resyncing'
        })}
      />
    );

    expect(screen.getByTestId('turn-indicator-resyncing')).toHaveTextContent(/resyncing turn state/i);
    expect(screen.queryByTestId('turn-indicator-resync-failed')).not.toBeInTheDocument();
  });

  it('shows failure copy and calls retry callback when available', () => {
    const onRetryResync = vi.fn();

    render(
      <TurnIndicator
        onRetryResync={onRetryResync}
        state={createState({
          errorMessage: 'Snapshot refresh failed.',
          resyncState: 'failed'
        })}
      />
    );

    expect(screen.getByTestId('turn-indicator-resync-failed')).toHaveTextContent(
      /snapshot refresh failed/i
    );

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetryResync).toHaveBeenCalledTimes(1);
  });

  it('omits retry button when no retry callback is provided', () => {
    render(
      <TurnIndicator
        state={createState({
          errorMessage: 'Snapshot refresh failed.',
          resyncState: 'failed'
        })}
      />
    );

    expect(screen.getByTestId('turn-indicator-resync-failed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  it('falls back to unknown-error copy when failed state has no explicit error message', () => {
    render(
      <TurnIndicator
        state={createState({
          errorMessage: null,
          resyncState: 'failed'
        })}
      />
    );

    expect(screen.getByTestId('turn-indicator-resync-failed')).toHaveTextContent(/unknown error/i);
  });
});
