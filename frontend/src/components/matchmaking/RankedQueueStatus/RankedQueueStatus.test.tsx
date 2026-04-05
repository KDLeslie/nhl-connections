/* Purpose: Verify ranked queue status rendering for idle, searching, expanded policy, reconnect, and timeout states. */
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RankedMatchmakingState } from '../../../state/matchmaking/rankedMatchmakingState';
import { RankedQueueStatus } from './RankedQueueStatus';

function createState(overrides: Partial<RankedMatchmakingState> = {}): RankedMatchmakingState {
  return {
    activeBandState: 'initial',
    isRealtimeConnected: true,
    lastError: null,
    lastUpdatedAt: '2026-03-21T00:00:00.000Z',
    matchId: null,
    message: 'Searching for in-band opponents with connection priority.',
    messageCode: 'RANKED_QUEUE_SEARCHING',
    participantId: null,
    preferredOpponentClass: 'none',
    ratingStatus: 'established',
    requestId: 'request-ui',
    status: 'searching_initial_band',
    timeoutAt: '2026-03-21T00:00:45.000Z',
    viewState: 'searching',
    waitProgressSeconds: 4,
    ...overrides
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('RankedQueueStatus', () => {
  it('renders idle guidance before queue entry', () => {
    render(
      <RankedQueueStatus
        state={createState({
          requestId: null,
          status: null,
          viewState: 'idle'
        })}
      />
    );

    expect(screen.getByTestId('ranked-queue-status-idle')).toBeInTheDocument();
    expect(screen.getByText(/begin fair-match search/i)).toBeInTheDocument();
  });

  it('renders active searching state with connection-priority guidance', () => {
    render(
      <RankedQueueStatus
        state={createState({
          preferredOpponentClass: 'connection_priority_within_band'
        })}
      />
    );

    expect(screen.getByTestId('ranked-queue-status-active')).toBeInTheDocument();
    expect(screen.getByText('Searching For Opponent')).toBeInTheDocument();
    expect(screen.getByText('searching initial band')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-status-connection-priority')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-status-active')).toHaveAttribute('aria-live', 'polite');
    expect(screen.queryByTestId('ranked-queue-status-provisional-policy')).not.toBeInTheDocument();
  });

  it('renders provisional reconnect messaging and timeout hint when request times out', () => {
    render(
      <RankedQueueStatus
        state={createState({
          isRealtimeConnected: false,
          message: 'No acceptable opponent was found before timeout.',
          messageCode: 'RANKED_QUEUE_NO_MATCH_FOUND',
          preferredOpponentClass: 'provisional_preferred',
          status: 'timed_out',
          viewState: 'timed_out',
          waitProgressSeconds: 47
        })}
      />
    );

    expect(screen.getByText('Search Timed Out')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-status-provisional-policy')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-status-reconnect-hint')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-status-timeout-hint')).toBeInTheDocument();
    expect(screen.getByText('47s')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-status-active')).toHaveAttribute('aria-live', 'assertive');
  });

  it('uses assertive live region for delayed and access-denied queue outcomes', () => {
    const { rerender } = render(
      <RankedQueueStatus
        state={createState({
          message: 'Delay message',
          messageCode: 'RANKED_QUEUE_CREATION_DELAY',
          status: 'requeued_after_creation_failure',
          viewState: 'delayed'
        })}
      />
    );

    expect(screen.getByTestId('ranked-queue-status-active')).toHaveAttribute('aria-live', 'assertive');

    rerender(
      <RankedQueueStatus
        state={createState({
          message: 'Access denied',
          messageCode: null,
          viewState: 'access_denied'
        })}
      />
    );

    expect(screen.getByTestId('ranked-queue-status-active')).toHaveAttribute('aria-live', 'assertive');
  });

  it('falls back to idle status text when active request has no explicit status', () => {
    render(
      <RankedQueueStatus
        state={createState({
          activeBandState: null,
          status: null,
          viewState: 'loading'
        })}
      />
    );

    expect(screen.getByText('idle')).toBeInTheDocument();
    expect(screen.getByText('initial')).toBeInTheDocument();
    expect(screen.getByText('Starting Ranked Queue')).toBeInTheDocument();
  });

  it('increments wait progress each second while searching', () => {
    vi.useFakeTimers();

    render(
      <RankedQueueStatus
        state={createState({
          viewState: 'searching',
          waitProgressSeconds: 4
        })}
      />
    );

    expect(screen.getByText('4s')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText('7s')).toBeInTheDocument();
  });
});
