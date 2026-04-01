/* Purpose: Present single-player practice completion metrics after the end player is reached. */
import React from 'react';
import type {
  PracticeAvailableFullPathResult,
  PracticeCompletionResult,
  PracticePlayer,
  PracticeTemporaryUnavailableFullPathResult,
  PracticeUnavailableFullPathResult
} from '../../../services/practice/singlePlayerPracticeClient';
import { buildPlayerImageUrl, handlePlayerImageError } from '../../../utils/playerHeadshots';

type PracticeVisibleFullPathResult =
  | PracticeAvailableFullPathResult
  | PracticeTemporaryUnavailableFullPathResult
  | PracticeUnavailableFullPathResult;

export interface CompletionResultPanelProps {
  completionResult: PracticeCompletionResult | null;
  endPlayer?: PracticePlayer;
  fullPathResult?: PracticeVisibleFullPathResult | null;
  isLoadingFullPath?: boolean;
  onCloseFullPath?: () => void;
  onRetryFullPath?: () => void;
  onStartNewChallenge?: () => void;
  onViewFullPath?: () => void;
}

/**
 * Render the post-completion practice metrics and replay action.
 */
export function CompletionResultPanel({
  completionResult,
  endPlayer,
  fullPathResult = null,
  isLoadingFullPath = false,
  onCloseFullPath,
  onRetryFullPath,
  onStartNewChallenge,
  onViewFullPath
}: CompletionResultPanelProps) {
  if (!completionResult) {
    return null;
  }

  const completionOutcome = completionResult.outcome ?? 'solved';
  const canStartNewChallenge = typeof onStartNewChallenge === 'function';
  const canCloseFullPath = typeof onCloseFullPath === 'function';
  const canRetryFullPath = typeof onRetryFullPath === 'function';
  const canViewFullPath = typeof onViewFullPath === 'function';
  const showViewFullPathButton = canViewFullPath && !isLoadingFullPath && !fullPathResult;
  const formattedStepCount = new Intl.NumberFormat('en-US').format(completionResult.stepCount);
  const formattedShortestPathLength = new Intl.NumberFormat('en-US').format(
    completionResult.shortestPathLength
  );

  return (
    <section className="practice-completion-panel" data-testid="practice-completion-panel">
      <p className="eyebrow">
        {completionOutcome === 'gave_up' ? 'Challenge Ended' : 'Challenge Complete'}
      </p>
      <h2>{completionOutcome === 'gave_up' ? 'Optimal solution ready' : 'Connection solved'}</h2>
      <p>
        {completionOutcome === 'gave_up'
          ? endPlayer
            ? `You gave up before reaching ${endPlayer.displayName}.`
            : 'You gave up before reaching the final player.'
          : endPlayer
            ? `You reached ${endPlayer.displayName}.`
            : 'You reached the final player.'}
      </p>
      <dl className="practice-completion-metrics">
        <div>
          <dt>Your Connections</dt>
          <dd>{formattedStepCount}</dd>
        </div>
        <div>
          <dt>Optimal Connections</dt>
          <dd>{formattedShortestPathLength}</dd>
        </div>
      </dl>
      <div className="guest-action-row">
        {showViewFullPathButton ? (
          <button onClick={onViewFullPath} type="button">
            View Optimal Solution
          </button>
        ) : null}
        <button
          disabled={!canStartNewChallenge}
          onClick={onStartNewChallenge}
          type="button"
        >
          Start New Challenge
        </button>
      </div>

      {isLoadingFullPath ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Optimal Solution</h3>
          <p role="status">Loading the authoritative optimal solution...</p>
          {canCloseFullPath ? (
            <button onClick={onCloseFullPath} type="button">
              Cancel Optimal Solution
            </button>
          ) : null}
        </section>
      ) : null}

      {fullPathResult?.kind === 'available' ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Optimal Solution</h3>
          <p>Follow the minimum player chain from the start player to the end player.</p>
          <ol className="practice-chain-list" data-testid="practice-full-path-list">
            {fullPathResult.fullPath.map((player, index) => {
              const isStart = player.playerId === fullPathResult.startPlayer.playerId;
              const isEnd = player.playerId === fullPathResult.endPlayer.playerId;

              return (
                <li className="practice-chain-item" data-testid="practice-full-path-step" key={`${player.playerId}-${player.sequenceIndex}`}>
                  <span className="practice-chain-order">{index + 1}</span>
                  <article className="chain-entry-player-card practice-chain-player-card">
                    <div className="chain-entry-player-photo">
                      <img
                        alt={`${player.displayName} headshot`}
                        onError={handlePlayerImageError}
                        src={buildPlayerImageUrl(player.playerId)}
                      />
                    </div>
                    <div className="practice-chain-copy practice-chain-copy--detailed">
                      <strong>{player.displayName}</strong>
                      <span>{player.teamContext}</span>
                      <span>{player.overlapSeasonContext}</span>
                    </div>
                  </article>
                  {isStart || isEnd ? (
                    <div className="practice-chain-badge-group">
                      {isStart ? <span className="practice-chain-badge">Start</span> : null}
                      {isEnd ? <span className="practice-chain-badge">End</span> : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
          <p className="practice-full-path-meta">
            {new Intl.NumberFormat('en-US').format(fullPathResult.fullPath.length)} players.{' '}
            {new Intl.NumberFormat('en-US').format(Math.max(fullPathResult.fullPath.length - 1, 0))}{' '}
            connections. Loaded in{' '}
            {new Intl.NumberFormat('en-US').format(fullPathResult.displayLatencyMs)}ms.
          </p>
          {canCloseFullPath ? (
            <button onClick={onCloseFullPath} type="button">
              Close Optimal Solution
            </button>
          ) : null}
        </section>
      ) : null}

      {fullPathResult?.kind === 'temporary_unavailable' ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Optimal Solution</h3>
          <p role="alert">{fullPathResult.message}</p>
          <div className="guest-action-row">
            {canRetryFullPath ? (
              <button onClick={onRetryFullPath} type="button">
                Retry Optimal Solution
              </button>
            ) : null}
            {canCloseFullPath ? (
              <button onClick={onCloseFullPath} type="button">
                Close Optimal Solution
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {fullPathResult?.kind === 'unavailable_invalid_or_incomplete' ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Optimal Solution</h3>
          <p role="status">{fullPathResult.message}</p>
          {canCloseFullPath ? (
            <button onClick={onCloseFullPath} type="button">
              Dismiss
            </button>
          ) : null}
        </section>
      ) : null}
    </section>
  );
}
