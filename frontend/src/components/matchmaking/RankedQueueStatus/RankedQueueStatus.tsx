/* Purpose: Render canonical ranked queue progress states for searching, expansion, delay, requeue, and timeout outcomes. */
import React from 'react';
import type { RankedMatchmakingState } from '../../../state/matchmaking/rankedMatchmakingState';

const HEADING_BY_VIEW_STATE: Record<RankedMatchmakingState['viewState'], string> = {
  access_denied: 'Ranked Queue Access Blocked',
  delayed: 'Match Creation Delayed',
  expanded: 'Search Expanded',
  idle: 'Ranked Queue Idle',
  loading: 'Starting Ranked Queue',
  matched: 'Opponent Found',
  requeued: 'Requeued After Delay',
  searching: 'Searching For Opponent',
  timed_out: 'Search Timed Out'
};

function statusLabel(status: RankedMatchmakingState['status']) {
  if (!status) {
    return 'idle';
  }

  return status.replaceAll('_', ' ');
}

function shouldTickWaitProgress(viewState: RankedMatchmakingState['viewState']) {
  return (
    viewState === 'searching' ||
    viewState === 'expanded' ||
    viewState === 'delayed' ||
    viewState === 'requeued'
  );
}

/**
 * Render one ranked queue status panel from store state.
 */
export function RankedQueueStatus({
  state
}: {
  state: RankedMatchmakingState;
}) {
  const [localElapsedSeconds, setLocalElapsedSeconds] = React.useState(0);

  React.useEffect(() => {
    setLocalElapsedSeconds(0);
  }, [state.lastUpdatedAt, state.requestId, state.viewState, state.waitProgressSeconds]);

  React.useEffect(() => {
    if (!state.requestId || !shouldTickWaitProgress(state.viewState)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setLocalElapsedSeconds((currentSeconds) => currentSeconds + 1);
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [state.requestId, state.viewState]);

  if (!state.requestId) {
    return (
      <section aria-live="polite" data-testid="ranked-queue-status-idle">
        <h3>{HEADING_BY_VIEW_STATE.idle}</h3>
        <p>Enter ranked queue to begin fair-match search with in-band and connection-quality constraints.</p>
      </section>
    );
  }

  const ariaLive =
    state.viewState === 'timed_out' ||
    state.viewState === 'delayed' ||
    state.viewState === 'access_denied'
      ? 'assertive'
      : 'polite';
  const displayedWaitProgressSeconds = state.waitProgressSeconds + localElapsedSeconds;

  return (
    <section aria-live={ariaLive} data-testid="ranked-queue-status-active">
      <h3>{HEADING_BY_VIEW_STATE[state.viewState]}</h3>
      <p data-testid="ranked-queue-status-message">{state.message}</p>

      <dl>
        <div>
          <dt>Request ID</dt>
          <dd>{state.requestId}</dd>
        </div>
        <div>
          <dt>Queue status</dt>
          <dd>{statusLabel(state.status)}</dd>
        </div>
        <div>
          <dt>Band state</dt>
          <dd>{state.activeBandState ?? 'initial'}</dd>
        </div>
        <div>
          <dt>Wait progress</dt>
          <dd>{displayedWaitProgressSeconds}s</dd>
        </div>
      </dl>

      {state.preferredOpponentClass === 'connection_priority_within_band' ? (
        <p data-testid="ranked-queue-status-connection-priority">
          Connection quality breaks ties between eligible in-band opponents.
        </p>
      ) : null}

      {state.preferredOpponentClass === 'provisional_preferred' ? (
        <p data-testid="ranked-queue-status-provisional-policy">
          Provisional policy is active, preferring provisional opponents before established fallback.
        </p>
      ) : null}

      {!state.isRealtimeConnected ? (
        <p data-testid="ranked-queue-status-reconnect-hint">
          Reconnect required. Use resync to recover the canonical queue state.
        </p>
      ) : null}

      {state.viewState === 'timed_out' ? (
        <p data-testid="ranked-queue-status-timeout-hint">
          Start a fresh queue request to search again.
        </p>
      ) : null}
    </section>
  );
}
