/* Purpose: Render UC-08 current-turn identity, timer, pause, and resync status messaging. */
import React from 'react';
import type { TurnIndicatorState } from '../../types/turnIndicator';
import { TURN_INDICATOR_MESSAGES } from './messages';

export interface TurnIndicatorProps {
  onRetryResync?: () => void;
  state: TurnIndicatorState;
}

function formatRemainingSeconds(remainingMs: number): number {
  return Math.max(0, Math.ceil(Math.max(0, remainingMs) / 1000));
}

/**
 * Render one current-turn indicator banner with timer and recovery statuses.
 */
export function TurnIndicator({
  onRetryResync,
  state
}: TurnIndicatorProps) {
  const remainingSeconds = formatRemainingSeconds(state.remainingMs);

  return (
    <section aria-live="polite" data-testid="turn-indicator">
      <p>{TURN_INDICATOR_MESSAGES.currentTurn}</p>
      <strong data-testid="turn-indicator-player">{state.activePlayerName}</strong>
      <p data-testid="turn-indicator-timer">{remainingSeconds}s remaining</p>

      {state.isPaused ? (
        <p data-testid="turn-indicator-paused">
          {state.statusMessage ?? TURN_INDICATOR_MESSAGES.pausedDefault}
        </p>
      ) : null}

      {state.resyncState === 'resyncing' ? (
        <p data-testid="turn-indicator-resyncing">{TURN_INDICATOR_MESSAGES.resyncing}</p>
      ) : null}

      {state.resyncState === 'failed' ? (
        <div data-testid="turn-indicator-resync-failed">
          <p>
            {TURN_INDICATOR_MESSAGES.resyncFailedPrefix} {state.errorMessage ?? 'Unknown error'}
          </p>
          {onRetryResync ? (
            <button onClick={onRetryResync} type="button">
              {TURN_INDICATOR_MESSAGES.retry}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
