/* Purpose: Render the UC-28 ranked matchmaking queue page with entry, polling, reconnect-resync, and recovery feedback. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MatchAssignmentNotice } from '../components/matchmaking/MatchAssignmentNotice/MatchAssignmentNotice';
import { RankedQueueStatus } from '../components/matchmaking/RankedQueueStatus/RankedQueueStatus';
import type { ProfileSessionContext } from '../services/profileApiClient';
import {
  connectRankedMatchmakingWebSocket
} from '../services/matchmaking/rankedMatchmakingWebSocket';
import {
  createRankedMatchmakingStore,
  type RankedMatchmakingState
} from '../state/matchmaking/rankedMatchmakingState';

export interface RankedQueuePageProps {
  fallbackPollIntervalMs?: number;
  connectRealtime?: typeof connectRankedMatchmakingWebSocket;
  onMatchReady?: (payload: { matchId: string; participantId: string }) => void;
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createRankedMatchmakingStore>;
}

/**
 * Render ranked queue entry, queue lifecycle, and assignment-recovery flow.
 */
export function RankedQueuePage({
  connectRealtime = connectRankedMatchmakingWebSocket,
  fallbackPollIntervalMs = 3000,
  onMatchReady,
  sessionContext = null,
  store
}: RankedQueuePageProps) {
  const rankedQueueStore = useMemo(() => store ?? createRankedMatchmakingStore(), [store]);
  const [queueState, setQueueState] = useState<RankedMatchmakingState>(rankedQueueStore.getState());
  const autoJoinKeyRef = useRef<string | null>(null);
  const isRegisteredSession = sessionContext?.playerType === 'registered_user';

  useEffect(() => rankedQueueStore.subscribe(setQueueState), [rankedQueueStore]);
  useEffect(() => {
    if (!onMatchReady) {
      return;
    }

    if (
      queueState.viewState !== 'matched' ||
      !queueState.matchId ||
      !queueState.participantId
    ) {
      return;
    }

    const autoJoinKey = `${queueState.requestId ?? 'request'}:${queueState.matchId}:${queueState.participantId}`;
    if (autoJoinKeyRef.current === autoJoinKey) {
      return;
    }

    autoJoinKeyRef.current = autoJoinKey;
    onMatchReady({
      matchId: queueState.matchId,
      participantId: queueState.participantId
    });
  }, [
    onMatchReady,
    queueState.matchId,
    queueState.participantId,
    queueState.requestId,
    queueState.viewState
  ]);

  useEffect(() => {
    if (!isRegisteredSession || !sessionContext) {
      void rankedQueueStore.reset();
      return;
    }

    void rankedQueueStore.setRealtimeConnected(false);
    const connection = connectRealtime({
      onClose() {
        void rankedQueueStore.setRealtimeConnected(false);
      },
      onError() {
        void rankedQueueStore.setRealtimeConnected(false);
      },
      onEvent(event) {
        void rankedQueueStore.applyRealtimeEvent(event);
      },
      onOpen() {
        void rankedQueueStore.setRealtimeConnected(true);
        void rankedQueueStore.resync(sessionContext);
      },
      sessionId: sessionContext.sessionId
    });

    return () => {
      connection.close();
      void rankedQueueStore.setRealtimeConnected(false);
    };
  }, [connectRealtime, isRegisteredSession, rankedQueueStore, sessionContext]);

  const hasActiveRequest =
    Boolean(queueState.requestId) &&
    queueState.viewState !== 'matched' &&
    queueState.viewState !== 'timed_out';
  const canEnterQueue =
    isRegisteredSession &&
    (queueState.requestId === null || queueState.viewState === 'timed_out') &&
    queueState.viewState !== 'loading';

  useEffect(() => {
    if (
      !isRegisteredSession ||
      !sessionContext ||
      !hasActiveRequest ||
      queueState.isRealtimeConnected
    ) {
      return;
    }

    const pollHandle = window.setInterval(() => {
      void rankedQueueStore.refreshStatus(sessionContext);
    }, fallbackPollIntervalMs);

    return () => {
      window.clearInterval(pollHandle);
    };
  }, [
    fallbackPollIntervalMs,
    hasActiveRequest,
    isRegisteredSession,
    queueState.isRealtimeConnected,
    rankedQueueStore,
    sessionContext
  ]);

  const handleEnterQueue = useCallback(() => {
    void rankedQueueStore.enterQueue(sessionContext);
  }, [rankedQueueStore, sessionContext]);

  const handleRefresh = useCallback(() => {
    void rankedQueueStore.refreshStatus(sessionContext);
  }, [rankedQueueStore, sessionContext]);

  const handleLeaveQueue = useCallback(() => {
    void rankedQueueStore.leaveQueue(sessionContext);
  }, [rankedQueueStore, sessionContext]);

  const handleReconnectResync = useCallback(() => {
    void rankedQueueStore.resync(sessionContext);
  }, [rankedQueueStore, sessionContext]);

  const entryButtonLabel = canEnterQueue
    ? 'Enter Ranked Queue'
    : queueState.viewState === 'loading'
      ? 'Joining Ranked Queue...'
      : hasActiveRequest
        ? 'Queue Active'
        : 'Ranked Queue Unavailable';

  return (
    <section className="ranked-queue-page" data-testid="ranked-queue-page">
      <header>
        <h1>Ranked Matchmaking Queue</h1>
        <p>
          Ranked queue prefers in-band fairness, then connection quality. Search can expand over
          time, recover after delay, or end with a clear timeout outcome.
        </p>
      </header>

      {!isRegisteredSession ? (
        <p data-testid="ranked-queue-account-required">
          Ranked queue requires a registered account session.
        </p>
      ) : null}

      <div>
        <button
          disabled={!canEnterQueue}
          onClick={handleEnterQueue}
          type="button"
        >
          {entryButtonLabel}
        </button>
        <button
          disabled={!isRegisteredSession || !queueState.requestId}
          onClick={handleRefresh}
          type="button"
        >
          Refresh Queue Status
        </button>
        <button
          disabled={!isRegisteredSession || !queueState.requestId || queueState.viewState === 'matched'}
          onClick={handleLeaveQueue}
          type="button"
        >
          Leave Queue
        </button>
        <button
          disabled={!isRegisteredSession}
          onClick={handleReconnectResync}
          type="button"
        >
          Reconnect & Resync
        </button>
      </div>

      <RankedQueueStatus state={queueState} />
      <MatchAssignmentNotice state={queueState} />

      <section aria-label="queue-guidance" data-testid="ranked-queue-guidance">
        <h2>Queue Guidance</h2>
        <ul>
          <li>Searching: evaluating in-band opponents with connection-priority tie breaking.</li>
          <li>Expanded: widening search band after initial miss while preserving fairness rules.</li>
          <li>Delayed and Requeued: match creation failed; same request resumes with preserved wait.</li>
          <li>Timed Out: no acceptable match found before timeout; start a fresh queue request.</li>
          <li>Reconnect and Resync: recover the canonical request state without creating a new request.</li>
        </ul>
      </section>
    </section>
  );
}
