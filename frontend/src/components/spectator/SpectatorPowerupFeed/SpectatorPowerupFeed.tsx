/* Purpose: Render spectator-safe powerup activity and raise alerts when new visible powerup records arrive. */
import React, { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MatchPowerupFeedbackHistoryEntry } from '../../../services/matchPowerupFeedbackTypes';
import type { OpponentPowerupUsageReviewRecord } from '../../../services/opponentPowerupUsageTypes';
import {
  getSpectatorPowerupFeed,
  type SpectatorPowerupFeed,
  type SpectatorSessionContext
} from '../../../services/spectatorChain';
import { TransientMatchAlert } from '../../matchAlerts/TransientMatchAlert/TransientMatchAlert';
import { OpponentPowerupSummary } from '../../matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary';
import { PowerupHistoryPanel } from '../../matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel';

const DEFAULT_POLL_INTERVAL_MS = 1000;

function formatPowerupName(powerupId: string) {
  if (powerupId === 'skip') {
    return 'Skip';
  }

  if (powerupId === 'double_down') {
    return 'Double Down';
  }

  if (powerupId === 'list_teams') {
    return 'List Teams';
  }

  if (powerupId === 'steal') {
    return 'Steal';
  }

  if (powerupId === 'block') {
    return 'Block';
  }

  if (powerupId === 'speed_up') {
    return 'Speed Up';
  }

  if (powerupId === 'add_time') {
    return 'Add Time';
  }

  return powerupId;
}

function toRecordedAt(value: string) {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function latestFeedbackEntry(entries: MatchPowerupFeedbackHistoryEntry[]) {
  return [...entries].sort((left, right) => {
    const timestampDelta = toRecordedAt(left.recordedAt) - toRecordedAt(right.recordedAt);
    if (timestampDelta !== 0) {
      return timestampDelta;
    }

    return left.historyEntryId.localeCompare(right.historyEntryId);
  }).at(-1) ?? null;
}

function latestOpponentReviewRecord(entries: OpponentPowerupUsageReviewRecord[]) {
  return [...entries].sort((left, right) => {
    const timestampDelta = toRecordedAt(left.recordedAt) - toRecordedAt(right.recordedAt);
    if (timestampDelta !== 0) {
      return timestampDelta;
    }

    return left.reviewRecordId.localeCompare(right.reviewRecordId);
  }).at(-1) ?? null;
}

function resolveActorLabel(actorDisplayName: string | null | undefined, actorId: string | null | undefined) {
  if (typeof actorDisplayName === 'string' && actorDisplayName.trim().length > 0) {
    return actorDisplayName.trim();
  }

  if (typeof actorId === 'string' && actorId.length > 0) {
    return actorId;
  }

  return 'Unknown player';
}

function buildAlertFromFeed(feed: SpectatorPowerupFeed) {
  const feedbackEntry = latestFeedbackEntry(feed.feedbackHistory);
  const opponentRecord = latestOpponentReviewRecord(feed.opponentUsageReviewRecords);

  if (feedbackEntry && opponentRecord) {
    return toRecordedAt(feedbackEntry.recordedAt) >= toRecordedAt(opponentRecord.recordedAt)
      ? {
          body: feedbackEntry.historySummary,
          id: `feedback:${feedbackEntry.feedbackOutcomeId}`,
          title: `${resolveActorLabel(feedbackEntry.initiatingParticipantDisplayName, feedbackEntry.initiatingParticipantId)} used ${formatPowerupName(feedbackEntry.powerupId)}`
        }
      : {
          body: opponentRecord.reviewSummary,
          id: `opponent:${opponentRecord.usageOutcomeId}`,
          title: `${resolveActorLabel(opponentRecord.initiatingParticipantDisplayName, opponentRecord.initiatingParticipantId)} used ${formatPowerupName(opponentRecord.powerupId)}`
        };
  }

  if (feedbackEntry) {
    return {
      body: feedbackEntry.historySummary,
      id: `feedback:${feedbackEntry.feedbackOutcomeId}`,
      title: `${resolveActorLabel(feedbackEntry.initiatingParticipantDisplayName, feedbackEntry.initiatingParticipantId)} used ${formatPowerupName(feedbackEntry.powerupId)}`
    };
  }

  if (opponentRecord) {
    return {
      body: opponentRecord.reviewSummary,
      id: `opponent:${opponentRecord.usageOutcomeId}`,
      title: `${resolveActorLabel(opponentRecord.initiatingParticipantDisplayName, opponentRecord.initiatingParticipantId)} used ${formatPowerupName(opponentRecord.powerupId)}`
    };
  }

  return null;
}

export interface SpectatorPowerupFeedProps {
  loadPowerupFeed?: typeof getSpectatorPowerupFeed;
  matchId: string;
  pollIntervalMilliseconds?: number;
  sessionContext: SpectatorSessionContext;
}

/**
 * Render the spectator-visible powerup activity feed and surface newly-arrived items as alerts.
 */
export function SpectatorPowerupFeed({
  loadPowerupFeed = getSpectatorPowerupFeed,
  matchId,
  pollIntervalMilliseconds = DEFAULT_POLL_INTERVAL_MS,
  sessionContext
}: SpectatorPowerupFeedProps) {
  const [feed, setFeed] = useState<SpectatorPowerupFeed>({
    feedbackHistory: [],
    matchId,
    opponentUsageReviewRecords: []
  });
  const [status, setStatus] = useState<'error' | 'loading' | 'ready'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [alert, setAlert] = useState<{ body: string; id: string; title: string } | null>(null);
  const lastSeenFeedbackIdRef = useRef<string | null>(null);
  const lastSeenOpponentRecordIdRef = useRef<string | null>(null);
  const hasLoadedInitialFeedRef = useRef(false);
  const alertTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (alertTimeoutRef.current !== null) {
        window.clearTimeout(alertTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    hasLoadedInitialFeedRef.current = false;
    lastSeenFeedbackIdRef.current = null;
    lastSeenOpponentRecordIdRef.current = null;
    if (alertTimeoutRef.current !== null) {
      window.clearTimeout(alertTimeoutRef.current);
      alertTimeoutRef.current = null;
    }
    setFeed({
      feedbackHistory: [],
      matchId,
      opponentUsageReviewRecords: []
    });
    setAlert(null);
    setStatus('loading');
    setErrorMessage('');
  }, [matchId, sessionContext]);

  useEffect(() => {
    let cancelled = false;

    async function loadFeed({ allowStatusTransition }: { allowStatusTransition: boolean }) {
      try {
        const nextFeed = await loadPowerupFeed(matchId, sessionContext);
        if (cancelled) {
          return;
        }

        const latestFeedback = latestFeedbackEntry(nextFeed.feedbackHistory);
        const latestOpponentRecord = latestOpponentReviewRecord(nextFeed.opponentUsageReviewRecords);
        const hasNewFeedItem =
          hasLoadedInitialFeedRef.current &&
          ((latestFeedback?.historyEntryId ?? null) !== lastSeenFeedbackIdRef.current ||
            (latestOpponentRecord?.reviewRecordId ?? null) !== lastSeenOpponentRecordIdRef.current);

        lastSeenFeedbackIdRef.current = latestFeedback?.historyEntryId ?? null;
        lastSeenOpponentRecordIdRef.current = latestOpponentRecord?.reviewRecordId ?? null;
        hasLoadedInitialFeedRef.current = true;

        startTransition(() => {
          setFeed(nextFeed);
          setErrorMessage('');
          if (allowStatusTransition) {
            setStatus('ready');
          }
        });

        if (!hasNewFeedItem) {
          return;
        }

        const nextAlert = buildAlertFromFeed(nextFeed);
        if (!nextAlert) {
          return;
        }

        if (alertTimeoutRef.current !== null) {
          window.clearTimeout(alertTimeoutRef.current);
        }

        setAlert(nextAlert);
        alertTimeoutRef.current = window.setTimeout(() => {
          setAlert(null);
          alertTimeoutRef.current = null;
        }, 3000);
      } catch (error) {
        if (cancelled) {
          return;
        }

        startTransition(() => {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load spectator powerup activity.'
          );
          if (allowStatusTransition) {
            setStatus('error');
          }
        });
      }
    }

    void loadFeed({
      allowStatusTransition: true
    });

    const intervalId = window.setInterval(() => {
      void loadFeed({
        allowStatusTransition: false
      });
    }, pollIntervalMilliseconds);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [loadPowerupFeed, matchId, pollIntervalMilliseconds, sessionContext]);

  const hasActivity = useMemo(
    () => feed.feedbackHistory.length > 0 || feed.opponentUsageReviewRecords.length > 0,
    [feed.feedbackHistory.length, feed.opponentUsageReviewRecords.length]
  );

  return (
    <section className="spectator-powerup-feed" data-testid="spectator-powerup-feed">
      {alert && typeof document !== 'undefined'
        ? createPortal(
            <div className="match-transient-alert-host match-transient-alert-host--top-fixed">
              <TransientMatchAlert
                body={alert.body}
                testId="spectator-powerup-transient-alert"
                title={alert.title}
              />
            </div>,
            document.body
          )
        : null}

      <div className="spectator-powerup-feed__header">
        <div>
          <p className="eyebrow">Powerups</p>
          <h3>Live Powerup Activity</h3>
        </div>
      </div>

      <div className="match-powerups-panel__feed">
        {status === 'loading' ? (
          <section>
            <p>Loading powerup activity...</p>
          </section>
        ) : null}

        {status === 'error' ? (
          <section role="alert">
            <p>{errorMessage}</p>
          </section>
        ) : null}

        {status !== 'loading' && !hasActivity ? (
          <section>
            <p>No powerup notifications yet.</p>
          </section>
        ) : null}

        {feed.feedbackHistory.length > 0 ? (
          <PowerupHistoryPanel entries={feed.feedbackHistory} />
        ) : null}

        {feed.opponentUsageReviewRecords.length > 0 ? (
          <OpponentPowerupSummary reviewRecords={feed.opponentUsageReviewRecords} summaries={[]} />
        ) : null}
      </div>
    </section>
  );
}
