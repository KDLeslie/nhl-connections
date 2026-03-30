/* Purpose: Present single-player practice completion metrics after the end player is reached. */
import React from 'react';
import type {
  PracticeAvailableFullPathResult,
  PracticeCompletionResult,
  PracticePlayer,
  PracticeTemporaryUnavailableFullPathResult,
  PracticeUnavailableFullPathResult
} from '../../../services/practice/singlePlayerPracticeClient';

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

  const canStartNewChallenge = typeof onStartNewChallenge === 'function';
  const canCloseFullPath = typeof onCloseFullPath === 'function';
  const canRetryFullPath = typeof onRetryFullPath === 'function';
  const canViewFullPath = typeof onViewFullPath === 'function';
  const showViewFullPathButton = canViewFullPath && !isLoadingFullPath && !fullPathResult;

  return (
    <section className="practice-completion-panel" data-testid="practice-completion-panel">
      <p className="eyebrow">Challenge Complete</p>
      <h2>Connection solved</h2>
      <p>
        {endPlayer ? `You reached ${endPlayer.displayName}.` : 'You reached the final player.'}
      </p>
      <dl className="practice-completion-metrics">
        <div>
          <dt>Your Steps</dt>
          <dd>{completionResult.stepCount}</dd>
        </div>
        <div>
          <dt>Known Shortest Path</dt>
          <dd>{completionResult.shortestPathLength}</dd>
        </div>
      </dl>
      <div className="guest-action-row">
        {showViewFullPathButton ? (
          <button onClick={onViewFullPath} type="button">
            Review Full Path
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
          <h3>Full Connection Path</h3>
          <p role="status">Loading the authoritative full connection path...</p>
          {canCloseFullPath ? (
            <button onClick={onCloseFullPath} type="button">
              Cancel Full Path
            </button>
          ) : null}
        </section>
      ) : null}

      {fullPathResult?.kind === 'available' ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Full Connection Path</h3>
          <p>
            Showing all {fullPathResult.fullPath.length} players in exact order from start to end.
          </p>
          <ol data-testid="practice-full-path-list">
            {fullPathResult.fullPath.map((step) => {
              const isStart = step.playerId === fullPathResult.startPlayer.playerId;
              const isEnd = step.playerId === fullPathResult.endPlayer.playerId;

              return (
                <li data-testid="practice-full-path-step" key={`${step.playerId}-${step.sequenceIndex}`}>
                  <p>Step {step.sequenceIndex + 1}</p>
                  <p>
                    <strong>{step.displayName}</strong>
                    {isStart ? ' Start' : ''}
                    {isEnd ? ' End' : ''}
                  </p>
                  <p>{step.teamContext}</p>
                  <p>{step.overlapSeasonContext}</p>
                </li>
              );
            })}
          </ol>
          <p>Loaded in {fullPathResult.displayLatencyMs}ms.</p>
          {canCloseFullPath ? (
            <button onClick={onCloseFullPath} type="button">
              Close Full Path
            </button>
          ) : null}
        </section>
      ) : null}

      {fullPathResult?.kind === 'temporary_unavailable' ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Full Connection Path</h3>
          <p role="alert">{fullPathResult.message}</p>
          <div className="guest-action-row">
            {canRetryFullPath ? (
              <button onClick={onRetryFullPath} type="button">
                Retry Full Path
              </button>
            ) : null}
            {canCloseFullPath ? (
              <button onClick={onCloseFullPath} type="button">
                Close Full Path
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {fullPathResult?.kind === 'unavailable_invalid_or_incomplete' ? (
        <section className="guest-state-card" data-testid="practice-full-path-panel">
          <h3>Full Connection Path</h3>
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
