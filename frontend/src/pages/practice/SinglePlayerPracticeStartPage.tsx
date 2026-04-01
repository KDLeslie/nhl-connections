/* Purpose: Render the shared startup and in-progress practice layout for UC-30. */
import React from 'react';
import type {
  PracticeAccessDeniedResult,
  PracticeAttemptState,
  PracticeGenerationFailedResult,
  PracticeGenerationTimeoutResult,
  PracticeNotFoundResult
} from '../../services/practice/singlePlayerPracticeClient';
import { ConnectionChainPanel } from '../../components/practice/ConnectionChainPanel/ConnectionChainPanel';
import { PlayerSummaryCard } from '../../components/player/PlayerSummaryCard';

type PracticeLoadFailure =
  | PracticeAccessDeniedResult
  | PracticeGenerationFailedResult
  | PracticeGenerationTimeoutResult
  | PracticeNotFoundResult;

export interface SinglePlayerPracticeStartPageProps {
  attemptState: PracticeAttemptState | null;
  children?: React.ReactNode;
  failure?: PracticeLoadFailure | null;
  isLoading?: boolean;
  onRetryStart?: () => void;
  retryLabel?: string;
}

/**
 * Render the single-player practice startup shell and the active attempt read model.
 */
export function SinglePlayerPracticeStartPage({
  attemptState,
  children,
  failure = null,
  isLoading = false,
  onRetryStart,
  retryLabel = 'Try Again'
}: SinglePlayerPracticeStartPageProps) {
  if (!attemptState) {
    return (
      <section className="practice-page" data-testid="single-player-practice-start-page">
        <p className="eyebrow">Solo Practice</p>
        <h1>Single-Player Practice</h1>
        <p>
          Start a random NHL player connection puzzle and work from the opening player to the
          final target one teammate at a time.
        </p>
        <article className="guest-state-card">
          {isLoading ? <p role="status">Preparing your practice challenge...</p> : null}
          {failure ? <p role="alert">{failure.message}</p> : null}
          {!isLoading && onRetryStart ? (
            <button
              onClick={() => {
                onRetryStart();
              }}
              type="button"
            >
              {retryLabel}
            </button>
          ) : null}
          {children}
        </article>
      </section>
    );
  }

  return (
    <section className="practice-page" data-testid="single-player-practice-start-page">
      <header className="practice-header">
        <p className="eyebrow">Solo Practice</p>
        <h1>Single-Player Practice</h1>
        <p>
          Follow the accepted chain from the start player to the end player. Shortest-path
          guidance appears only after completion.
        </p>
      </header>

      <div className="practice-state-grid">
        <PlayerSummaryCard
          className="practice-player-summary-card"
          displayName={attemptState.startPlayer.displayName}
          label="Start Player"
          playerId={attemptState.startPlayer.playerId}
          testId="practice-start-player-card"
        />
        <PlayerSummaryCard
          className="practice-player-summary-card"
          displayName={attemptState.endPlayer.displayName}
          label="End Player"
          playerId={attemptState.endPlayer.playerId}
          testId="practice-end-player-card"
        />
        <PlayerSummaryCard
          className="practice-player-summary-card"
          displayName={attemptState.currentPlayer.displayName}
          label="Current Player"
          playerId={attemptState.currentPlayer.playerId}
          testId="practice-current-player-card"
        />
        <article className="guest-state-card" data-testid="practice-step-count-card">
          <h2>Step Count</h2>
          <p>{attemptState.stepCount}</p>
        </article>
      </div>

      <ConnectionChainPanel
        chain={attemptState.chain}
        currentPlayerId={attemptState.currentPlayer.playerId}
      />

      {children}
    </section>
  );
}
