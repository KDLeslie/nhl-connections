/* Purpose: Render UC-10 authoritative timer countdown and resync status feedback for timeout-sensitive turns. */
import React from 'react';

export interface TimeoutTimerDisplayProps {
  expiresAt: string | null;
  remainingMs: number;
  resyncState: 'failed' | 'idle' | 'resyncing';
  statusMessage?: string | null;
}

function formatRemainingSeconds(remainingMs: number) {
  return Math.max(0, Math.ceil(Math.max(0, remainingMs) / 1000));
}

/**
 * Render one timeout timer display that always prefers server-authoritative values.
 */
export function TimeoutTimerDisplay({
  expiresAt,
  remainingMs,
  resyncState,
  statusMessage = null
}: TimeoutTimerDisplayProps) {
  if (!expiresAt) {
    return <p data-testid="timeout-timer-unavailable">Timer unavailable.</p>;
  }

  const remainingSeconds = formatRemainingSeconds(remainingMs);

  return (
    <section data-testid="timeout-timer-display">
      <p data-testid="timeout-timer-remaining">{remainingSeconds}s remaining</p>
      <p data-testid="timeout-timer-expires-at">Expires at: {expiresAt}</p>
      {remainingSeconds === 0 ? (
        <p data-testid="timeout-timer-expired">Turn timer expired.</p>
      ) : null}
      {resyncState === 'resyncing' ? (
        <p data-testid="timeout-timer-resyncing">
          {statusMessage ?? 'Resyncing timer with the server...'}
        </p>
      ) : null}
      {resyncState === 'failed' ? (
        <p data-testid="timeout-timer-resync-failed">
          {statusMessage ?? 'Unable to resync timer right now.'}
        </p>
      ) : null}
    </section>
  );
}
