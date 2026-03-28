/* Purpose: Present single-player practice completion metrics after the end player is reached. */
import React from 'react';
import type {
  PracticeCompletionResult,
  PracticePlayer
} from '../../../services/practice/singlePlayerPracticeClient';

export interface CompletionResultPanelProps {
  completionResult: PracticeCompletionResult | null;
  endPlayer?: PracticePlayer;
  onStartNewChallenge?: () => void;
}

/**
 * Render the post-completion practice metrics and replay action.
 */
export function CompletionResultPanel({
  completionResult,
  endPlayer,
  onStartNewChallenge
}: CompletionResultPanelProps) {
  if (!completionResult) {
    return null;
  }

  const canStartNewChallenge = typeof onStartNewChallenge === 'function';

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
      <button
        disabled={!canStartNewChallenge}
        onClick={onStartNewChallenge}
        type="button"
      >
        Start New Challenge
      </button>
    </section>
  );
}
