/* Purpose: Verify TurnIndicator renders active-player identity, timer values, and paused messaging branches. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TurnIndicator } from './TurnIndicator';
import type { TurnIndicatorState } from '../../types/turnIndicator';

function createState(overrides: Partial<TurnIndicatorState> = {}): TurnIndicatorState {
  return {
    activePlayerAvatar: null,
    activePlayerId: '8478402',
    activePlayerName: 'Connor McDavid',
    isPaused: false,
    isSpectator: false,
    matchId: 'match-1',
    participants: [],
    remainingMs: 19_500,
    resyncState: 'idle',
    serverTimestamp: '2026-03-20T18:00:10.500Z',
    turnId: 'turn-2',
    ...overrides
  };
}

describe('TurnIndicator', () => {
  it('renders active-player identity and rounds remaining seconds up to the nearest second', () => {
    render(<TurnIndicator state={createState()} />);

    expect(screen.getByTestId('turn-indicator-player')).toHaveTextContent(/connor mcdavid/i);
    expect(screen.getByTestId('turn-indicator-timer')).toHaveTextContent('20s remaining');
  });

  it('uses the configured turn duration when calculating timer progress', () => {
    render(
      <TurnIndicator
        state={createState({
          remainingMs: 22_500,
          turnDurationSeconds: 45
        })}
      />
    );

    expect(screen.getByText('23s').parentElement).toHaveStyle({ '--turn-progress': '51%' });
  });

  it('renders zero seconds when remaining time is negative', () => {
    render(<TurnIndicator state={createState({ remainingMs: -500 })} />);

    expect(screen.getByTestId('turn-indicator-timer')).toHaveTextContent('0s remaining');
  });

  it('renders paused messaging with provided status copy', () => {
    render(
      <TurnIndicator
        state={createState({
          isPaused: true,
          statusMessage: 'Waiting for the active player to reconnect.'
        })}
      />
    );

    expect(screen.getByTestId('turn-indicator-paused')).toHaveTextContent(
      /waiting for the active player to reconnect/i
    );
  });

  it('renders paused messaging fallback copy when statusMessage is absent', () => {
    render(
      <TurnIndicator
        state={createState({
          isPaused: true,
          statusMessage: null
        })}
      />
    );

    expect(screen.getByTestId('turn-indicator-paused')).toHaveTextContent(/waiting for the active player/i);
  });
});
