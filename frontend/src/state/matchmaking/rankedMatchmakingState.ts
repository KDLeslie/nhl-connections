/* Purpose: Track UC-28 ranked queue lifecycle state for entry, polling, reconnect, and recovery UI flows. */
import {
  enterRankedMatchmakingQueue,
  getRankedMatchmakingRequestStatus,
  leaveRankedMatchmakingQueue,
  type RankedMatchmakingActiveBandState,
  type RankedMatchmakingMessageCode,
  type RankedMatchmakingPreferredOpponentClass,
  type RankedMatchmakingRatingStatus,
  type RankedMatchmakingRealtimeEvent,
  type RankedMatchmakingRequestSnapshot,
  type RankedMatchmakingRequestStatus
} from '../../services/matchmaking/rankedMatchmakingApiClient';
import type {
  ProfileSessionContext,
  RegisteredProfileSessionContext
} from '../../services/profileApiClient';

const MESSAGE_BY_CODE: Record<RankedMatchmakingMessageCode, string> = {
  RANKED_QUEUE_CREATION_DELAY:
    'Match creation was delayed. Your queue request stays active with preserved wait progress.',
  RANKED_QUEUE_EXPANDED:
    'Search has expanded to include a wider rating range while keeping fairness constraints.',
  RANKED_QUEUE_MATCHED: 'Opponent found. Preparing your ranked match now.',
  RANKED_QUEUE_NO_MATCH_FOUND:
    'No acceptable opponent was found before timeout. You can start a fresh queue request.',
  RANKED_QUEUE_REQUEUED:
    'You were requeued after a creation issue. Search resumed on the same request.',
  RANKED_QUEUE_SEARCHING: 'Searching for in-band opponents with connection priority.'
};

export type RankedQueueViewState =
  | 'access_denied'
  | 'delayed'
  | 'expanded'
  | 'idle'
  | 'loading'
  | 'matched'
  | 'requeued'
  | 'searching'
  | 'timed_out';

export interface RankedMatchmakingState {
  activeBandState: RankedMatchmakingActiveBandState | null;
  isRealtimeConnected: boolean;
  lastError: string | null;
  lastUpdatedAt: string | null;
  matchId: string | null;
  participantId: string | null;
  message: string | null;
  messageCode: RankedMatchmakingMessageCode | null;
  preferredOpponentClass: RankedMatchmakingPreferredOpponentClass;
  ratingStatus: RankedMatchmakingRatingStatus | null;
  requestId: string | null;
  status: RankedMatchmakingRequestStatus | null;
  timeoutAt: string | null;
  viewState: RankedQueueViewState;
  waitProgressSeconds: number;
}

function isRegisteredSession(
  sessionContext: ProfileSessionContext | null
): sessionContext is RegisteredProfileSessionContext {
  return sessionContext !== null && sessionContext.playerType === 'registered_user';
}

function mapSnapshotToViewState(snapshot: RankedMatchmakingRequestSnapshot): RankedQueueViewState {
  if (snapshot.status === 'matched') {
    return 'matched';
  }

  if (snapshot.status === 'timed_out') {
    return 'timed_out';
  }

  if (snapshot.messageCode === 'RANKED_QUEUE_CREATION_DELAY') {
    return 'delayed';
  }

  if (
    snapshot.messageCode === 'RANKED_QUEUE_REQUEUED' ||
    snapshot.status === 'requeued_after_creation_failure'
  ) {
    return 'requeued';
  }

  if (
    snapshot.messageCode === 'RANKED_QUEUE_EXPANDED' ||
    snapshot.status === 'searching_expanded_band' ||
    snapshot.activeBandState === 'expanded'
  ) {
    return 'expanded';
  }

  return 'searching';
}

function toMessage(snapshot: RankedMatchmakingRequestSnapshot) {
  return MESSAGE_BY_CODE[snapshot.messageCode] ?? MESSAGE_BY_CODE.RANKED_QUEUE_SEARCHING;
}

function applySnapshot({
  clock,
  previous,
  snapshot
}: {
  clock: { now: () => Date };
  previous: RankedMatchmakingState;
  snapshot: RankedMatchmakingRequestSnapshot;
}): RankedMatchmakingState {
  return {
    ...previous,
    activeBandState: snapshot.activeBandState,
    lastError: null,
    lastUpdatedAt: clock.now().toISOString(),
    matchId: snapshot.matchId,
    participantId: snapshot.participantId,
    message: toMessage(snapshot),
    messageCode: snapshot.messageCode,
    preferredOpponentClass: snapshot.preferredOpponentClass,
    ratingStatus: snapshot.ratingStatus,
    requestId: snapshot.requestId,
    status: snapshot.status,
    timeoutAt: snapshot.timeoutAt,
    viewState: mapSnapshotToViewState(snapshot),
    waitProgressSeconds: snapshot.waitProgressSeconds
  };
}

function createAccessDeniedState(previous: RankedMatchmakingState, message: string): RankedMatchmakingState {
  return {
    ...previous,
    lastError: message,
    message,
    messageCode: null,
    viewState: 'access_denied'
  };
}

function createIdleState(previous: RankedMatchmakingState, message: string): RankedMatchmakingState {
  return {
    ...previous,
    activeBandState: null,
    lastError: null,
    lastUpdatedAt: previous.lastUpdatedAt,
    matchId: null,
    participantId: null,
    message,
    messageCode: null,
    preferredOpponentClass: 'none',
    ratingStatus: null,
    requestId: null,
    status: null,
    timeoutAt: null,
    viewState: 'idle',
    waitProgressSeconds: 0
  };
}

function toRealtimeSnapshot(
  state: RankedMatchmakingState,
  event: RankedMatchmakingRealtimeEvent
): RankedMatchmakingRequestSnapshot | null {
  const requestId = event.payload.requestId || state.requestId!;

  const baseSnapshot: RankedMatchmakingRequestSnapshot = {
    activeBandState: state.activeBandState ?? 'initial',
    matchId: state.matchId,
    participantId: state.participantId,
    messageCode: state.messageCode ?? 'RANKED_QUEUE_SEARCHING',
    preferredOpponentClass: state.preferredOpponentClass,
    ratingStatus: state.ratingStatus ?? 'unrated',
    requestId,
    status: state.status ?? 'searching_initial_band',
    timeoutAt: state.timeoutAt ?? '1970-01-01T00:00:00.000Z',
    waitProgressSeconds: event.payload.waitProgressSeconds
  };

  switch (event.eventType) {
    case 'ranked_queue_searching':
      return {
        ...baseSnapshot,
        messageCode: 'RANKED_QUEUE_SEARCHING',
        status: 'searching_initial_band'
      };

    case 'ranked_queue_expanded':
      return {
        ...baseSnapshot,
        activeBandState: 'expanded',
        messageCode: 'RANKED_QUEUE_EXPANDED',
        status: 'searching_expanded_band'
      };

    case 'ranked_queue_creation_delay':
      return {
        ...baseSnapshot,
        messageCode: 'RANKED_QUEUE_CREATION_DELAY',
        status: 'requeued_after_creation_failure'
      };

    case 'ranked_queue_requeued':
      return {
        ...baseSnapshot,
        messageCode: 'RANKED_QUEUE_REQUEUED',
        status: 'requeued_after_creation_failure'
      };

    case 'ranked_queue_matched':
      return {
        ...baseSnapshot,
        matchId: event.payload.matchId,
        messageCode: 'RANKED_QUEUE_MATCHED',
        participantId: event.payload.participantId ?? baseSnapshot.participantId,
        status: 'matched'
      };

    case 'ranked_queue_no_match_found':
      return {
        ...baseSnapshot,
        matchId: null,
        participantId: null,
        messageCode: 'RANKED_QUEUE_NO_MATCH_FOUND',
        status: 'timed_out'
      };

    default:
      return null;
  }
}

/**
 * Build the initial ranked queue state before entry.
 */
export function createInitialRankedMatchmakingState(): RankedMatchmakingState {
  return {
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
  };
}

/**
 * Create a lightweight ranked queue state container for frontend page and component flows.
 */
export function createRankedMatchmakingStore({
  clock = { now: () => new Date() },
  enterQueueRequest = enterRankedMatchmakingQueue,
  readStatus = getRankedMatchmakingRequestStatus,
  leaveQueueRequest = leaveRankedMatchmakingQueue
}: {
  clock?: { now: () => Date };
  enterQueueRequest?: typeof enterRankedMatchmakingQueue;
  leaveQueueRequest?: typeof leaveRankedMatchmakingQueue;
  readStatus?: typeof getRankedMatchmakingRequestStatus;
} = {}) {
  let state = createInitialRankedMatchmakingState();
  const listeners = new Set<(nextState: RankedMatchmakingState) => void>();

  function emit(nextState: RankedMatchmakingState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  const store = {
    applyRealtimeEvent(event: RankedMatchmakingRealtimeEvent | null) {
      if (!event || !state.requestId) {
        return state;
      }

      if (event.requestId !== state.requestId && event.payload.requestId !== state.requestId) {
        return state;
      }

      const snapshot = toRealtimeSnapshot(state, event);
      if (!snapshot) {
        return state;
      }

      emit(
        applySnapshot({
          clock,
          previous: {
            ...state,
            isRealtimeConnected: true
          },
          snapshot
        })
      );
      return state;
    },
    async enterQueue(sessionContext: ProfileSessionContext | null) {
      if (!isRegisteredSession(sessionContext)) {
        emit(
          createAccessDeniedState(
            state,
            'Ranked queue requires an authenticated registered account session.'
          )
        );
        return state;
      }

      emit({
        ...state,
        lastError: null,
        message: null,
        viewState: 'loading'
      });

      try {
        const result = await enterQueueRequest(sessionContext);

        if (result.kind === 'accepted') {
          emit(
            applySnapshot({
              clock,
              previous: state,
              snapshot: result.snapshot
            })
          );
          return state;
        }

        emit(createAccessDeniedState(state, result.message));
        return state;
      } catch {
        emit(
          createAccessDeniedState(state, 'Ranked queue entry is temporarily unavailable. Please retry.')
        );
        return state;
      }
    },
    getState() {
      return state;
    },
    async leaveQueue(sessionContext: ProfileSessionContext | null) {
      if (!state.requestId) {
        return state;
      }

      if (!isRegisteredSession(sessionContext)) {
        emit(
          createAccessDeniedState(
            state,
            'Ranked queue requires an authenticated registered account session.'
          )
        );
        return state;
      }

      try {
        const result = await leaveQueueRequest(state.requestId, sessionContext);

        if (result.kind === 'left') {
          emit(createIdleState(state, 'You left ranked queue.'));
          return state;
        }

        if (result.kind === 'not_found') {
          emit(createIdleState(state, 'Your ranked queue request is already closed.'));
          return state;
        }

        emit(createAccessDeniedState(state, result.message));
        return state;
      } catch {
        emit({
          ...state,
          lastError: 'Unable to leave ranked queue right now.',
          message: 'Leave request failed. Please try again.'
        });
        return state;
      }
    },
    async refreshStatus(sessionContext: ProfileSessionContext | null) {
      if (!state.requestId) {
        return state;
      }

      if (!isRegisteredSession(sessionContext)) {
        emit(
          createAccessDeniedState(
            state,
            'Ranked queue requires an authenticated registered account session.'
          )
        );
        return state;
      }

      try {
        const result = await readStatus(state.requestId, sessionContext);

        if (result.kind === 'status') {
          emit(
            applySnapshot({
              clock,
              previous: state,
              snapshot: result.snapshot
            })
          );
          return state;
        }

        if (result.kind === 'not_found') {
          emit(createIdleState(state, 'Your ranked queue request is no longer active.'));
          return state;
        }

        emit(createAccessDeniedState(state, result.message));
        return state;
      } catch {
        emit({
          ...state,
          lastError: 'Unable to refresh ranked queue status right now.',
          message: 'Status refresh failed. Please retry shortly.'
        });
        return state;
      }
    },
    reset() {
      emit(createInitialRankedMatchmakingState());
      return state;
    },
    async resync(sessionContext: ProfileSessionContext | null) {
      emit({
        ...state,
        isRealtimeConnected: true,
        lastError: null
      });

      if (!state.requestId) {
        return state;
      }

      return store.refreshStatus(sessionContext);
    },
    setRealtimeConnected(isRealtimeConnected: boolean) {
      emit({
        ...state,
        isRealtimeConnected
      });
      return state;
    },
    subscribe(listener: (nextState: RankedMatchmakingState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };

  return store;
}
