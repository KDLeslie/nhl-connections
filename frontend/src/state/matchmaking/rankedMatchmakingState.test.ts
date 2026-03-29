/* Purpose: Verify ranked queue state transitions for entry, polling, realtime events, reconnect, and leave flows. */
import { describe, expect, it, vi } from 'vitest';
import type {
  RankedMatchmakingRealtimeEvent,
  RankedMatchmakingRequestSnapshot
} from '../../services/matchmaking/rankedMatchmakingApiClient';
import { createInitialRankedMatchmakingState, createRankedMatchmakingStore } from './rankedMatchmakingState';

const registeredSession = {
  playerType: 'registered_user' as const,
  sessionId: 'session-ranked'
};

const guestSession = {
  guestSessionId: 'guest-ranked',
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
    requestId: 'request-ranked',
    status: 'searching_initial_band',
    timeoutAt: '2026-03-21T00:00:00.000Z',
    waitProgressSeconds: 0,
    ...overrides
  };
}

describe('rankedMatchmakingState', () => {
  it('creates the initial queue state', () => {
    expect(createInitialRankedMatchmakingState()).toEqual({
      activeBandState: null,
      isRealtimeConnected: true,
      lastError: null,
      lastUpdatedAt: null,
      matchId: null,
      participantId: null,
      message: 'Enter ranked queue to start searching for a fair opponent.',
      messageCode: null,
      preferredOpponentClass: 'none',
      ratingStatus: null,
      requestId: null,
      status: null,
      timeoutAt: null,
      viewState: 'idle',
      waitProgressSeconds: 0
    });
  });

  it('denies queue entry when session is missing or not registered', async () => {
    const enterQueueRequest = vi.fn();
    const store = createRankedMatchmakingStore({
      enterQueueRequest
    });

    await store.enterQueue(null);
    expect(store.getState().viewState).toBe('access_denied');

    await store.enterQueue(guestSession);
    expect(store.getState().viewState).toBe('access_denied');
    expect(store.getState().lastError).toMatch(/requires an authenticated registered account/i);
    expect(enterQueueRequest).not.toHaveBeenCalled();
  });

  it('maps accepted, forbidden, access-denied, and failed entry outcomes', async () => {
    const enterQueueRequest = vi
      .fn()
      .mockResolvedValueOnce({
        duplicated: false,
        kind: 'accepted',
        snapshot: createSnapshot({
          status: 'searching_initial_band'
        })
      })
      .mockResolvedValueOnce({
        duplicated: true,
        kind: 'accepted',
        snapshot: createSnapshot({
          activeBandState: 'expanded',
          messageCode: 'RANKED_QUEUE_EXPANDED',
          status: 'searching_expanded_band',
          waitProgressSeconds: 9
        })
      })
      .mockResolvedValueOnce({
        duplicated: false,
        kind: 'accepted',
        snapshot: {
          ...createSnapshot(),
          messageCode: 'RANKED_QUEUE_UNKNOWN'
        } as unknown as RankedMatchmakingRequestSnapshot
      })
      .mockResolvedValueOnce({
        errorCode: 'RANKED_MATCHMAKING_FORBIDDEN',
        kind: 'forbidden',
        message: 'Forbidden for this session.',
        queueRequestCreated: false
      })
      .mockResolvedValueOnce({
        errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
        kind: 'access_denied',
        message: 'Session invalid.'
      })
      .mockRejectedValueOnce(new Error('service unavailable'));

    const store = createRankedMatchmakingStore({
      clock: {
        now: () => new Date('2026-03-21T00:00:01.000Z')
      },
      enterQueueRequest
    });

    await store.enterQueue(registeredSession);
    expect(store.getState().viewState).toBe('searching');

    await store.enterQueue(registeredSession);
    expect(store.getState().viewState).toBe('expanded');
    expect(store.getState().waitProgressSeconds).toBe(9);

    await store.enterQueue(registeredSession);
    expect(store.getState().viewState).toBe('searching');
    expect(store.getState().message).toBe(
      'Searching for in-band opponents with connection priority.'
    );

    await store.enterQueue(registeredSession);
    expect(store.getState().viewState).toBe('access_denied');
    expect(store.getState().message).toBe('Forbidden for this session.');

    await store.enterQueue(registeredSession);
    expect(store.getState().viewState).toBe('access_denied');
    expect(store.getState().message).toBe('Session invalid.');

    await store.enterQueue(registeredSession);
    expect(store.getState().message).toMatch(/temporarily unavailable/i);
  });

  it('refreshes queue status and handles no-request, denied, not-found, and failure branches', async () => {
    const enterQueueRequest = vi.fn().mockResolvedValue({
      duplicated: false,
      kind: 'accepted',
      snapshot: createSnapshot()
    });
    const readStatus = vi
      .fn()
      .mockResolvedValueOnce({
        kind: 'status',
        snapshot: createSnapshot({
          activeBandState: 'expanded',
          messageCode: 'RANKED_QUEUE_EXPANDED',
          status: 'searching_expanded_band',
          waitProgressSeconds: 15
        })
      })
      .mockResolvedValueOnce({
        errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
        kind: 'access_denied',
        message: 'Status denied.'
      })
      .mockRejectedValueOnce(new Error('refresh failed'))
      .mockResolvedValueOnce({
        errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
        kind: 'not_found',
        message: 'Gone.'
      });

    const store = createRankedMatchmakingStore({
      enterQueueRequest,
      readStatus
    });

    await store.refreshStatus(registeredSession);
    expect(readStatus).not.toHaveBeenCalled();

    await store.enterQueue(registeredSession);

    await store.refreshStatus(registeredSession);
    expect(store.getState().viewState).toBe('expanded');

    await store.refreshStatus(guestSession);
    expect(store.getState().viewState).toBe('access_denied');

    await store.refreshStatus(registeredSession);
    expect(store.getState().message).toBe('Status denied.');

    await store.refreshStatus(registeredSession);
    expect(store.getState().lastError).toMatch(/unable to refresh/i);

    await store.refreshStatus(registeredSession);
    expect(store.getState().viewState).toBe('idle');
    expect(store.getState().requestId).toBeNull();
  });

  it('leaves queue and handles no-request, denied, not-found, and failure branches', async () => {
    const enterQueueRequest = vi
      .fn()
      .mockResolvedValueOnce({
        duplicated: false,
        kind: 'accepted',
        snapshot: createSnapshot({
          requestId: 'request-ranked-a'
        })
      })
      .mockResolvedValueOnce({
        duplicated: false,
        kind: 'accepted',
        snapshot: createSnapshot({
          requestId: 'request-ranked-b'
        })
      });
    const leaveQueueRequest = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
        kind: 'access_denied',
        message: 'Leave denied.'
      })
      .mockRejectedValueOnce(new Error('leave failed'))
      .mockResolvedValueOnce({
        errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
        kind: 'not_found',
        message: 'Request missing.'
      })
      .mockResolvedValueOnce({
        kind: 'left'
      });

    const store = createRankedMatchmakingStore({
      enterQueueRequest,
      leaveQueueRequest
    });

    await store.leaveQueue(registeredSession);
    expect(leaveQueueRequest).not.toHaveBeenCalled();

    await store.enterQueue(registeredSession);

    await store.leaveQueue(guestSession);
    expect(store.getState().viewState).toBe('access_denied');

    await store.leaveQueue(registeredSession);
    expect(store.getState().message).toBe('Leave denied.');

    await store.leaveQueue(registeredSession);
    expect(store.getState().lastError).toMatch(/unable to leave/i);

    await store.leaveQueue(registeredSession);
    expect(store.getState().viewState).toBe('idle');
    expect(store.getState().requestId).toBeNull();

    await store.enterQueue(registeredSession);
    await store.leaveQueue(registeredSession);
    expect(store.getState().viewState).toBe('idle');
    expect(store.getState().message).toMatch(/left ranked queue/i);
  });

  it('applies realtime events, reconnect resync, reset, and subscription behavior', async () => {
    const enterQueueRequest = vi.fn().mockResolvedValue({
      duplicated: false,
      kind: 'accepted',
      snapshot: createSnapshot({
        requestId: 'request-realtime',
        waitProgressSeconds: 2
      })
    });
    const readStatus = vi.fn().mockResolvedValue({
      kind: 'status',
      snapshot: createSnapshot({
        activeBandState: 'expanded',
        messageCode: 'RANKED_QUEUE_EXPANDED',
        requestId: 'request-realtime',
        status: 'searching_expanded_band',
        waitProgressSeconds: 8
      })
    });

    const store = createRankedMatchmakingStore({
      enterQueueRequest,
      readStatus
    });

    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setRealtimeConnected(false);
    expect(store.getState().isRealtimeConnected).toBe(false);

    await store.resync(registeredSession);
    expect(readStatus).not.toHaveBeenCalled();

    await store.enterQueue(registeredSession);

    store.applyRealtimeEvent(null);
    expect(store.getState().requestId).toBe('request-realtime');

    store.applyRealtimeEvent({
      eventType: 'ranked_queue_expanded',
      payload: {
        matchId: null,
        messageCode: 'RANKED_QUEUE_EXPANDED',
        occurredAt: '2026-03-21T00:00:03.000Z',
        requestId: 'other-request',
        waitProgressSeconds: 10
      },
      requestId: 'other-request'
    });
    expect(store.getState().requestId).toBe('request-realtime');

    const events: RankedMatchmakingRealtimeEvent[] = [
      {
        eventType: 'ranked_queue_searching',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_SEARCHING',
          occurredAt: '2026-03-21T00:00:04.000Z',
          requestId: 'request-realtime',
          waitProgressSeconds: 11
        },
        requestId: 'request-realtime'
      },
      {
        eventType: 'ranked_queue_expanded',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_EXPANDED',
          occurredAt: '2026-03-21T00:00:05.000Z',
          requestId: 'request-realtime',
          waitProgressSeconds: 12
        },
        requestId: 'request-realtime'
      },
      {
        eventType: 'ranked_queue_creation_delay',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_CREATION_DELAY',
          occurredAt: '2026-03-21T00:00:06.000Z',
          preservedWaitProgress: true,
          requestId: 'request-realtime',
          timeoutWindowReset: false,
          waitProgressSeconds: 13
        },
        requestId: 'request-realtime'
      },
      {
        eventType: 'ranked_queue_requeued',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_REQUEUED',
          occurredAt: '2026-03-21T00:00:07.000Z',
          preservedWaitProgress: true,
          requestId: 'request-realtime',
          timeoutWindowReset: false,
          waitProgressSeconds: 14
        },
        requestId: 'request-realtime'
      },
      {
        eventType: 'ranked_queue_matched',
        payload: {
          matchId: 'match-realtime',
          messageCode: 'RANKED_QUEUE_MATCHED',
          occurredAt: '2026-03-21T00:00:08.000Z',
          requestId: 'request-realtime',
          waitProgressSeconds: 15
        },
        requestId: 'request-realtime'
      },
      {
        eventType: 'ranked_queue_no_match_found',
        payload: {
          matchId: null,
          messageCode: 'RANKED_QUEUE_NO_MATCH_FOUND',
          occurredAt: '2026-03-21T00:00:09.000Z',
          requestId: 'request-realtime',
          waitProgressSeconds: 16
        },
        requestId: 'request-realtime'
      }
    ];

    for (const event of events) {
      store.applyRealtimeEvent(event);
    }

    expect(store.getState().viewState).toBe('timed_out');
    expect(store.getState().matchId).toBeNull();

    store.applyRealtimeEvent({
      eventType: 'ranked_queue_unknown' as unknown as RankedMatchmakingRealtimeEvent['eventType'],
      payload: {
        matchId: null,
        messageCode: 'RANKED_QUEUE_SEARCHING',
        occurredAt: '2026-03-21T00:00:10.000Z',
        requestId: 'request-realtime',
        waitProgressSeconds: 17
      },
      requestId: 'request-realtime'
    });
    expect(store.getState().viewState).toBe('timed_out');

    await store.resync(registeredSession);
    expect(readStatus).toHaveBeenCalledTimes(1);
    expect(store.getState().viewState).toBe('expanded');

    await store.resync(guestSession);
    expect(store.getState().viewState).toBe('access_denied');

    const fallbackStore = createRankedMatchmakingStore({
      enterQueueRequest: vi.fn().mockResolvedValue({
        duplicated: false,
        kind: 'accepted',
        snapshot: {
          ...createSnapshot({
            requestId: 'request-fallback'
          }),
          activeBandState: null,
          messageCode: null,
          ratingStatus: null,
          status: null,
          timeoutAt: null
        } as unknown as RankedMatchmakingRequestSnapshot
      })
    });

    await fallbackStore.enterQueue(registeredSession);
    fallbackStore.applyRealtimeEvent({
      eventType: 'ranked_queue_searching',
      payload: {
        matchId: null,
        messageCode: 'RANKED_QUEUE_SEARCHING',
        occurredAt: '2026-03-21T00:00:11.000Z',
        requestId: '',
        waitProgressSeconds: 2
      },
      requestId: 'request-fallback'
    });

    expect(fallbackStore.getState().activeBandState).toBe('initial');
    expect(fallbackStore.getState().messageCode).toBe('RANKED_QUEUE_SEARCHING');
    expect(fallbackStore.getState().ratingStatus).toBe('unrated');
    expect(fallbackStore.getState().status).toBe('searching_initial_band');
    expect(fallbackStore.getState().timeoutAt).toBe('1970-01-01T00:00:00.000Z');

    store.reset();
    expect(store.getState().viewState).toBe('idle');

    store.applyRealtimeEvent(events[0]);
    expect(store.getState().viewState).toBe('idle');

    unsubscribe();
    store.setRealtimeConnected(false);
    expect(listener).toHaveBeenCalled();
  });
});
