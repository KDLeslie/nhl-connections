/* Purpose: Render UC-08 resynchronization progress/failure messaging with an optional retry action. */
import React from 'react';
import type { TurnResyncState } from '../../types/turnIndicator';

export interface ResyncBannerProps {
  errorMessage?: string | null;
  onRetry?: () => void;
  resyncState: TurnResyncState;
}

/**
 * Render one resync banner for non-idle turn-state recovery states.
 */
export function ResyncBanner({
  errorMessage = null,
  onRetry,
  resyncState
}: ResyncBannerProps) {
  if (resyncState === 'idle') {
    return null;
  }

  if (resyncState === 'resyncing') {
    return (
      <section aria-live="polite" data-testid="resync-banner">
        <p>Resyncing turn state...</p>
      </section>
    );
  }

  return (
    <section aria-live="assertive" data-testid="resync-banner">
      <p>{errorMessage ?? 'Turn state sync failed.'}</p>
      {onRetry ? (
        <button onClick={onRetry} type="button">
          Retry
        </button>
      ) : null}
    </section>
  );
}
