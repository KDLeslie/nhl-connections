/* Purpose: Render UC-29 canonical empty and temporary-unavailable leaderboard status notices with retry and fallback actions. */
import React from 'react';
import type { CompetitiveLeaderboardFallbackView } from '../../../services/competitiveLeaderboardApi';
import type { CompetitiveLeaderboardPanelState } from '../../../state/competitiveLeaderboardState';

export interface LeaderboardStatusNoticeProps {
  availableFallbackViews?: CompetitiveLeaderboardFallbackView[];
  manualRetryAvailable?: boolean;
  message?: string | null;
  nextAutoRetrySeconds?: number | null;
  onManualRetry?: () => void;
  onSelectFallbackView?: (view: CompetitiveLeaderboardFallbackView) => void;
  panelState: CompetitiveLeaderboardPanelState;
  stateMessageKey?: string | null;
}

/**
 * Build one readable label for fallback-view action buttons.
 */
function describeFallbackView(view: CompetitiveLeaderboardFallbackView) {
  if (view.scope === 'global') {
    return 'Switch to global leaderboard';
  }

  return `Switch to ${view.scope} leaderboard (${view.qualifier ?? 'default'})`;
}

/**
 * Render status notices for loading, empty, and temporary-unavailable leaderboard states.
 */
export function LeaderboardStatusNotice({
  availableFallbackViews = [],
  manualRetryAvailable = false,
  message = null,
  nextAutoRetrySeconds = null,
  onManualRetry,
  onSelectFallbackView,
  panelState,
  stateMessageKey = null
}: LeaderboardStatusNoticeProps) {
  if (panelState === 'loading') {
    return (
      <article className="leaderboard-status-notice" data-testid="leaderboard-status-loading">
        <p>Loading competitive leaderboard...</p>
      </article>
    );
  }

  if (panelState === 'temporary_unavailable') {
    return (
      <article
        className="leaderboard-status-notice leaderboard-status-notice--warning"
        data-testid="leaderboard-status-temporary-unavailable"
      >
        <p className="leaderboard-status-notice__key">{stateMessageKey}</p>
        <p>{message ?? 'Competitive leaderboard is temporarily unavailable.'}</p>
        {typeof nextAutoRetrySeconds === 'number' ? (
          <p data-testid="leaderboard-status-auto-retry">Auto retry in {nextAutoRetrySeconds}s</p>
        ) : null}
        {manualRetryAvailable ? (
          <button
            className="leaderboard-status-notice__action"
            data-testid="leaderboard-status-manual-retry"
            onClick={() => {
              onManualRetry?.();
            }}
            type="button"
          >
            Retry now
          </button>
        ) : null}
      </article>
    );
  }

  if (panelState === 'empty') {
    return (
      <article
        className="leaderboard-status-notice leaderboard-status-notice--empty"
        data-testid="leaderboard-status-empty"
      >
        <p className="leaderboard-status-notice__key">{stateMessageKey}</p>
        <p>{message ?? 'No ranked players currently qualify for this leaderboard view.'}</p>
        <div className="leaderboard-status-notice__fallbacks">
          {availableFallbackViews.map((view) => (
            <button
              className="leaderboard-status-notice__action"
              data-testid={`leaderboard-fallback-${view.scope}-${view.qualifier ?? 'none'}`}
              key={`${view.scope}:${view.qualifier ?? 'none'}`}
              onClick={() => {
                onSelectFallbackView?.(view);
              }}
              type="button"
            >
              {describeFallbackView(view)}
            </button>
          ))}
        </div>
      </article>
    );
  }

  return null;
}
