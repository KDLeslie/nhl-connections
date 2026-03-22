/* Purpose: Verify ranked queue page behavior for entry, polling, reconnect-resync, and session access boundaries. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RankedMatchmakingRequestSnapshot } from '../services/matchmaking/rankedMatchmakingApiClient';
import { createRankedMatchmakingStore } from '../state/matchmaking/rankedMatchmakingState';
import { RankedQueuePage } from './RankedQueuePage';

const registeredSession = {
  playerType: 'registered_user' as const,
  sessionId: 'session-page'
};

const guestSession = {
  guestSessionId: 'guest-page',
  playerType: 'guest_user' as const
};

function createSnapshot(overrides: Partial<RankedMatchmakingRequestSnapshot> = {}): RankedMatchmakingRequestSnapshot {
  return {
    activeBandState: 'initial',
    matchId: null,
    messageCode: 'RANKED_QUEUE_SEARCHING',
    preferredOpponentClass: 'none',
    ratingStatus: 'established',
    requestId: 'request-page',
    status: 'searching_initial_band',
    timeoutAt: '2026-03-22T00:00:00.000Z',
    waitProgressSeconds: 0,
    ...overrides
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('RankedQueuePage', () => {
  it('creates an internal ranked queue store when no store prop is provided', async () => {
    render(<RankedQueuePage sessionContext={null} />);

    expect(screen.getByTestId('ranked-queue-page')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Ranked Queue Unavailable' })).toBeDisabled();
    });
  });

  it('shows account-required guidance and resets state when no session context exists', async () => {
    const store = createRankedMatchmakingStore();
    const resetSpy = vi.spyOn(store, 'reset');

    render(
      <RankedQueuePage
        sessionContext={null}
        store={store}
      />
    );

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalled();
    });
    expect(screen.getByTestId('ranked-queue-account-required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ranked Queue Unavailable' })).toBeDisabled();
  });

  it('enters ranked queue for registered sessions and enables queue controls', async () => {
    const user = userEvent.setup();
    const enterQueueRequest = vi.fn().mockResolvedValue({
      duplicated: false,
      kind: 'accepted',
      snapshot: createSnapshot()
    });
    const store = createRankedMatchmakingStore({
      enterQueueRequest
    });
    const setRealtimeConnectedSpy = vi.spyOn(store, 'setRealtimeConnected');

    render(
      <RankedQueuePage
        sessionContext={registeredSession}
        store={store}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Enter Ranked Queue' }));

    expect(enterQueueRequest).toHaveBeenCalledWith(registeredSession);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Queue Active' })).toBeInTheDocument();
    });
    expect(setRealtimeConnectedSpy).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('ranked-queue-status-active')).toBeInTheDocument();
    expect(screen.getByTestId('ranked-queue-guidance')).toBeInTheDocument();
  });

  it('keeps queue entry disabled for guest sessions', () => {
    const store = createRankedMatchmakingStore();

    render(
      <RankedQueuePage
        sessionContext={guestSession}
        store={store}
      />
    );

    expect(screen.getByTestId('ranked-queue-account-required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ranked Queue Unavailable' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Refresh Queue Status' })).toBeDisabled();
  });

  it('supports refresh, reconnect-resync, and leave actions for active requests', async () => {
    const user = userEvent.setup();
    const enterQueueRequest = vi.fn().mockResolvedValue({
      duplicated: false,
      kind: 'accepted',
      snapshot: createSnapshot({
        requestId: 'request-actions'
      })
    });
    const readStatus = vi.fn().mockResolvedValue({
      kind: 'status',
      snapshot: createSnapshot({
        requestId: 'request-actions',
        waitProgressSeconds: 3
      })
    });
    const leaveQueueRequest = vi.fn().mockResolvedValue({
      kind: 'left'
    });
    const store = createRankedMatchmakingStore({
      enterQueueRequest,
      leaveQueueRequest,
      readStatus
    });

    await store.enterQueue(registeredSession);
    const refreshSpy = vi.spyOn(store, 'refreshStatus');
    const resyncSpy = vi.spyOn(store, 'resync');
    const leaveSpy = vi.spyOn(store, 'leaveQueue');

    render(
      <RankedQueuePage
        sessionContext={registeredSession}
        store={store}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Refresh Queue Status' }));
    await user.click(screen.getByRole('button', { name: 'Reconnect & Resync' }));
    await user.click(screen.getByRole('button', { name: 'Leave Queue' }));

    expect(refreshSpy).toHaveBeenCalledWith(registeredSession);
    expect(resyncSpy).toHaveBeenCalledWith(registeredSession);
    expect(leaveSpy).toHaveBeenCalledWith(registeredSession);
    await waitFor(() => {
      expect(screen.getByTestId('match-assignment-notice-idle')).toBeInTheDocument();
    });
  });

  it('polls active queue status and stops polling after terminal outcomes', async () => {
    vi.useFakeTimers();

    const enterQueueRequest = vi.fn().mockResolvedValue({
      duplicated: false,
      kind: 'accepted',
      snapshot: createSnapshot({
        requestId: 'request-poll'
      })
    });
    const readStatus = vi.fn().mockResolvedValue({
      kind: 'status',
      snapshot: createSnapshot({
        requestId: 'request-poll',
        waitProgressSeconds: 5
      })
    });
    const store = createRankedMatchmakingStore({
      enterQueueRequest,
      readStatus
    });

    await store.enterQueue(registeredSession);

    render(
      <RankedQueuePage
        pollIntervalMs={1000}
        sessionContext={registeredSession}
        store={store}
      />
    );

    await act(async () => {
      vi.advanceTimersByTime(2200);
    });

    const callsDuringActiveSearch = readStatus.mock.calls.length;
    expect(callsDuringActiveSearch).toBeGreaterThanOrEqual(2);

    await act(async () => {
      store.applyRealtimeEvent({
        eventType: 'ranked_queue_no_match_found',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_NO_MATCH_FOUND',
          occurredAt: '2026-03-22T00:00:08.000Z',
          requestId: 'request-poll',
          waitProgressSeconds: 45
        },
        requestId: 'request-poll'
      });
    });

    await act(async () => {
      vi.advanceTimersByTime(2500);
    });

    expect(readStatus.mock.calls.length).toBe(callsDuringActiveSearch);
    expect(screen.getByRole('button', { name: 'Enter Ranked Queue' })).toBeEnabled();
  });
});
