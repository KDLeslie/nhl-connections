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
    participantId: null,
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

function createRealtimeConnectionStub() {
  return {
    close: vi.fn()
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('RankedQueuePage', () => {
  it('creates an internal ranked queue store when no store prop is provided', async () => {
    render(
      <RankedQueuePage
        connectRealtime={() => createRealtimeConnectionStub()}
        sessionContext={null}
      />
    );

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
        connectRealtime={() => createRealtimeConnectionStub()}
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
        connectRealtime={({ onOpen }) => {
          onOpen?.();
          return createRealtimeConnectionStub();
        }}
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
        connectRealtime={() => createRealtimeConnectionStub()}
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
        connectRealtime={() => createRealtimeConnectionStub()}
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

  it('forwards realtime close/error/event callbacks to the ranked queue store', async () => {
    const store = createRankedMatchmakingStore({
      enterQueueRequest: vi.fn().mockResolvedValue({
        duplicated: false,
        kind: 'accepted',
        snapshot: createSnapshot({
          requestId: 'request-realtime-callbacks'
        })
      })
    });
    await store.enterQueue(registeredSession);

    const applyRealtimeEventSpy = vi.spyOn(store, 'applyRealtimeEvent');
    const setRealtimeConnectedSpy = vi.spyOn(store, 'setRealtimeConnected');

    let onCloseHandler: (() => void) | undefined;
    let onErrorHandler: (() => void) | undefined;
    let onEventHandler:
      | ((event: Parameters<typeof store.applyRealtimeEvent>[0]) => void)
      | undefined;

    render(
      <RankedQueuePage
        connectRealtime={({ onClose, onError, onEvent }) => {
          onCloseHandler = onClose;
          onErrorHandler = onError;
          onEventHandler = onEvent as (event: Parameters<typeof store.applyRealtimeEvent>[0]) => void;
          return createRealtimeConnectionStub();
        }}
        sessionContext={registeredSession}
        store={store}
      />
    );

    await waitFor(() => {
      expect(onCloseHandler).toBeTypeOf('function');
      expect(onErrorHandler).toBeTypeOf('function');
      expect(onEventHandler).toBeTypeOf('function');
    });

    applyRealtimeEventSpy.mockClear();
    setRealtimeConnectedSpy.mockClear();

    await act(async () => {
      onEventHandler?.({
        eventType: 'ranked_queue_searching',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_SEARCHING',
          occurredAt: '2026-03-22T00:00:10.000Z',
          requestId: 'request-realtime-callbacks',
          waitProgressSeconds: 10
        },
        requestId: 'request-realtime-callbacks'
      });
      onErrorHandler?.();
      onCloseHandler?.();
    });

    expect(applyRealtimeEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'ranked_queue_searching'
      })
    );
    expect(setRealtimeConnectedSpy).toHaveBeenCalledWith(false);
    expect(setRealtimeConnectedSpy.mock.calls.filter(([connected]) => connected === false)).toHaveLength(2);
  });

  it('polls active queue status while realtime is disconnected and stops after terminal outcomes', async () => {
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
        connectRealtime={() => createRealtimeConnectionStub()}
        fallbackPollIntervalMs={1000}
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

  it('fires onMatchReady once when a match assignment arrives', async () => {
    const onMatchReady = vi.fn();
    const store = createRankedMatchmakingStore({
      enterQueueRequest: vi.fn().mockResolvedValue({
        duplicated: false,
        kind: 'accepted',
        snapshot: createSnapshot({
          requestId: 'request-ready'
        })
      })
    });

    await store.enterQueue(registeredSession);

    const { rerender } = render(
      <RankedQueuePage
        connectRealtime={() => createRealtimeConnectionStub()}
        onMatchReady={onMatchReady}
        sessionContext={registeredSession}
        store={store}
      />
    );

    expect(onMatchReady).not.toHaveBeenCalled();

    await act(async () => {
      store.applyRealtimeEvent({
        eventType: 'ranked_queue_matched',
        payload: {
          matchId: 'match-123',
          participantId: 'participant-123',
          messageCode: 'RANKED_QUEUE_MATCHED',
          occurredAt: '2026-03-22T00:00:10.000Z',
          requestId: 'request-ready',
          waitProgressSeconds: 10
        },
        requestId: 'request-ready'
      });
    });

    await waitFor(() => {
      expect(onMatchReady).toHaveBeenCalledTimes(1);
    });
    expect(onMatchReady).toHaveBeenCalledWith({
      matchId: 'match-123',
      participantId: 'participant-123'
    });

    const onMatchReadyNext = vi.fn();
    rerender(
      <RankedQueuePage
        connectRealtime={() => createRealtimeConnectionStub()}
        onMatchReady={onMatchReadyNext}
        sessionContext={registeredSession}
        store={store}
      />
    );
    expect(onMatchReadyNext).not.toHaveBeenCalled();

    await act(async () => {
      store.applyRealtimeEvent({
        eventType: 'ranked_queue_matched',
        payload: {
          matchId: 'match-123',
          participantId: 'participant-123',
          messageCode: 'RANKED_QUEUE_MATCHED',
          occurredAt: '2026-03-22T00:00:11.000Z',
          requestId: 'request-ready',
          waitProgressSeconds: 11
        },
        requestId: 'request-ready'
      });
    });

    expect(onMatchReady).toHaveBeenCalledTimes(1);
  });

  it('fires onMatchReady when a match assignment lacks a request id', async () => {
    const onMatchReady = vi.fn();
    const listeners = new Set<(state: unknown) => void>();
    const state = {
      activeBandState: 'initial',
      isRealtimeConnected: false,
      matchId: 'match-no-request',
      messageCode: 'RANKED_QUEUE_MATCHED',
      participantId: 'participant-no-request',
      preferredOpponentClass: 'none',
      ratingStatus: 'established',
      requestId: null,
      status: 'matched',
      timeoutAt: '2026-03-22T00:00:10.000Z',
      viewState: 'matched',
      waitProgressSeconds: 0
    };
    const store = {
      applyRealtimeEvent: vi.fn(),
      enterQueue: vi.fn(),
      getState: () => state,
      leaveQueue: vi.fn(),
      refreshStatus: vi.fn(),
      reset: vi.fn(),
      resync: vi.fn(),
      setRealtimeConnected: vi.fn(),
      subscribe: (listener: (nextState: typeof state) => void) => {
        listeners.add(listener as (state: unknown) => void);
        return () => listeners.delete(listener as (state: unknown) => void);
      }
    } as unknown as ReturnType<typeof createRankedMatchmakingStore>;

    render(
      <RankedQueuePage
        connectRealtime={() => createRealtimeConnectionStub()}
        onMatchReady={onMatchReady}
        sessionContext={null}
        store={store}
      />
    );

    await waitFor(() => {
      expect(onMatchReady).toHaveBeenCalledTimes(1);
    });
    expect(onMatchReady).toHaveBeenCalledWith({
      matchId: 'match-no-request',
      participantId: 'participant-no-request'
    });
  });
});
