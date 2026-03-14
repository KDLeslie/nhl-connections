/* Purpose: Render the UC-04 player profile snapshot, refresh semantics, recovery states, and full history access. */
import React, { startTransition, useEffect, useState } from 'react';
import {
  getProfileHistory,
  getProfileSummary,
  type ProfileHistoryResult,
  type ProfileSessionContext,
  type ProfileSummaryResult,
  type RegisteredProfileSessionContext
} from '../../services/profileApiClient';
import { RecentGamesList } from '../RecentGamesList/RecentGamesList';

export interface ProfilePageProps {
  loadHistory?: (sessionContext: RegisteredProfileSessionContext) => Promise<ProfileHistoryResult>;
  loadSummary?: (sessionContext: ProfileSessionContext) => Promise<ProfileSummaryResult>;
  sessionContext?: ProfileSessionContext | null;
}

/**
 * Render the profile snapshot page and keep the summary static until the player refreshes or revisits.
 */
export function ProfilePage({
  loadHistory = getProfileHistory,
  loadSummary = getProfileSummary,
  sessionContext = null
}: ProfilePageProps) {
  const [historyState, setHistoryState] = useState<ProfileHistoryResult | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [summaryState, setSummaryState] = useState<ProfileSummaryResult | null>(null);
  const registeredSessionContext =
    sessionContext?.playerType === 'registered_user' ? sessionContext : null;

  // UC-04 / SC-04 / AT-04 traceability: snapshot rendering, partial/error states, and refresh-only
  // updates are handled here for AT-04-01 through AT-04-08.
  useEffect(() => {
    let isCurrent = true;

    if (!sessionContext) {
      startTransition(() => {
        setHistoryState(null);
        setSummaryState(null);
      });
      return () => {
        isCurrent = false;
      };
    }

    setIsLoadingSummary(true);
    void loadSummary(sessionContext)
      .then((result) => {
        if (!isCurrent) {
          return;
        }

        startTransition(() => {
          setHistoryState(null);
          setSummaryState(result);
        });
      })
      .catch(() => {
        if (!isCurrent) {
          return;
        }

        startTransition(() => {
          setHistoryState(null);
          setSummaryState({
            errorCode: 'PROFILE_UNAVAILABLE',
            kind: 'unavailable',
            message: 'Profile data is temporarily unavailable.',
            retryHint: 'refresh_or_revisit_profile',
            retryable: true
          });
        });
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingSummary(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [loadSummary, refreshKey, sessionContext]);

  async function handleViewHistory(sessionContext: RegisteredProfileSessionContext) {
    setIsLoadingHistory(true);

    try {
      const result = await loadHistory(sessionContext);
      startTransition(() => {
        setHistoryState(result);
      });
    } catch {
      startTransition(() => {
        setHistoryState({
          errorCode: 'PROFILE_UNAVAILABLE',
          kind: 'unavailable',
          message: 'Profile history is temporarily unavailable.',
          retryHint: 'refresh_or_revisit_profile',
          retryable: true
        });
      });
    } finally {
      setIsLoadingHistory(false);
    }
  }

  function renderSummaryState() {
    if (!sessionContext) {
      return (
        <article className="profile-placeholder" data-testid="profile-placeholder">
          <p>Log in or start a guest session to view your profile snapshot.</p>
        </article>
      );
    }

    if (isLoadingSummary && !summaryState) {
      return (
        <article className="profile-placeholder" data-testid="profile-loading">
          <p>Loading profile snapshot...</p>
        </article>
      );
    }

    if (!summaryState) {
      return null;
    }

    if (summaryState.kind === 'access_denied') {
      return (
        <article className="profile-callout" data-testid="profile-access-denied">
          <h2>Profile Access Blocked</h2>
          <p>{summaryState.message}</p>
          <p>
            Recovery action:{' '}
            {summaryState.recoveryAction === 'relogin'
              ? 'Log in again.'
              : 'Start a new guest session.'}
          </p>
        </article>
      );
    }

    if (summaryState.kind === 'unavailable') {
      return (
        <article className="profile-callout" data-testid="profile-unavailable">
          <h2>Profile Unavailable</h2>
          <p>{summaryState.message}</p>
          <p>Retry by refreshing this view or revisiting the profile later.</p>
        </article>
      );
    }

    const snapshotCapturedAt = summaryState.snapshotCapturedAt;
    const snapshotLabel =
      summaryState.kind === 'partial' ? 'Partial Snapshot' : 'Current Snapshot';
    const eloRating =
      summaryState.kind === 'partial'
        ? summaryState.availableData.eloRating
        : summaryState.eloRating;
    const wins = summaryState.kind === 'partial' ? summaryState.availableData.wins : summaryState.wins;
    const losses =
      summaryState.kind === 'partial' ? summaryState.availableData.losses : summaryState.losses;
    const recentGames =
      summaryState.kind === 'partial'
        ? summaryState.availableData.recentGames ?? []
        : summaryState.recentGames;

    return (
      <div className="profile-content" data-testid="profile-summary">
        <div className="profile-header-row">
          <div>
            <p className="eyebrow">Profile Snapshot</p>
            <h2>{snapshotLabel}</h2>
          </div>
          <span className="profile-tag">{summaryState.playerType.replace('_', ' ')}</span>
        </div>
        <p className="profile-meta" data-testid="profile-snapshot-meta">
          Snapshot captured at {new Date(snapshotCapturedAt).toLocaleString('en-CA')}. This view
          stays fixed until you refresh or revisit.
        </p>

        {summaryState.kind === 'partial' ? (
          <div className="profile-callout" data-testid="profile-partial">
            <p>{summaryState.message}</p>
            <p>Missing fields: {summaryState.missingFields.join(', ')}</p>
          </div>
        ) : null}

        <div className="profile-summary-grid">
          <article className="profile-stat-card">
            <h3>Current ELO</h3>
            <p>{typeof eloRating === 'number' ? eloRating : 'Unavailable'}</p>
          </article>
          <article className="profile-stat-card">
            <h3>Record</h3>
            <p>
              {typeof wins === 'number' && typeof losses === 'number'
                ? `${wins}-${losses}`
                : 'Unavailable'}
            </p>
          </article>
          <article className="profile-stat-card">
            <h3>Auto Refresh</h3>
            <p>No</p>
          </article>
        </div>

        <RecentGamesList
          games={recentGames}
          missing={summaryState.kind === 'partial' && summaryState.missingFields.includes('recentGames')}
        />
      </div>
    );
  }

  function renderHistoryState() {
    if (!historyState) {
      return null;
    }

    if (historyState.kind === 'access_denied' || historyState.kind === 'unavailable') {
      return (
        <article className="profile-callout" data-testid="profile-history-error">
          <p>{historyState.message}</p>
        </article>
      );
    }

    if (historyState.kind === 'history_forbidden') {
      return (
        <article className="profile-callout" data-testid="profile-history-forbidden">
          <p>{historyState.message}</p>
        </article>
      );
    }

    return (
      <article className="profile-history" data-testid="profile-history">
        <div className="profile-header-row">
          <h3>Full History</h3>
          <span className="profile-tag">Registered Only</span>
        </div>
        <p className="profile-meta">
          Retrieved at {new Date(historyState.retrievedAt).toLocaleString('en-CA')}.
        </p>
        {historyState.games.length === 0 ? (
          <p>No historical games recorded yet.</p>
        ) : (
          <ul className="profile-history-list">
            {historyState.games.map((game) => (
              <li key={game.gameId}>
                <strong>{game.opponentLabel}</strong>
                <span>{game.outcome}</span>
                <span>{new Date(game.playedAt).toLocaleString('en-CA')}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    );
  }

  return (
    <section className="profile-page">
      <div className="profile-toolbar">
        <div>
          <h1>Player Profile</h1>
          <p>View your current ELO, win-loss record, and recent games in one static snapshot.</p>
        </div>
        <button
          disabled={!sessionContext || isLoadingSummary}
          onClick={() => {
            setRefreshKey((current) => current + 1);
          }}
          type="button"
        >
          {isLoadingSummary ? 'Refreshing...' : 'Refresh Snapshot'}
        </button>
      </div>

      {renderSummaryState()}

      {registeredSessionContext &&
      summaryState &&
      summaryState.kind !== 'access_denied' &&
      summaryState.kind !== 'unavailable' ? (
        <div className="profile-history-actions">
          <button
            disabled={isLoadingHistory}
            onClick={() => {
              void handleViewHistory(registeredSessionContext);
            }}
            type="button"
          >
            {isLoadingHistory ? 'Loading Full History...' : 'View Full History'}
          </button>
        </div>
      ) : null}

      {renderHistoryState()}
    </section>
  );
}
