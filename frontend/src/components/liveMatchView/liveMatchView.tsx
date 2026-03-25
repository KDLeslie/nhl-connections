/* Purpose: Render a compact authoritative live-match state panel for UC-40 realtime gameplay updates. */
import React from 'react';

export interface LiveMatchViewProps {
  isLive?: boolean;
  matchId: string;
  phase: string;
  stateVersion: number;
  timerRemainingMs: number;
  turnOwnerLabel: string;
}

function formatSeconds(milliseconds: number) {
  return Math.max(0, Math.ceil(milliseconds / 1000));
}

/**
 * Render the current authoritative realtime match state.
 */
export function LiveMatchView({
  isLive = true,
  matchId,
  phase,
  stateVersion,
  timerRemainingMs,
  turnOwnerLabel
}: LiveMatchViewProps) {
  return (
    <section aria-label="Live match view" data-testid="live-match-view">
      <p data-testid="live-match-view-status">{isLive ? 'Live updates connected' : 'Paused'}</p>
      <h2 data-testid="live-match-view-match-id">{matchId}</h2>
      <p data-testid="live-match-view-version">Version {stateVersion}</p>
      <p data-testid="live-match-view-phase">{phase}</p>
      <p data-testid="live-match-view-turn-owner">Turn: {turnOwnerLabel}</p>
      <p data-testid="live-match-view-timer">{formatSeconds(timerRemainingMs)}s remaining</p>
    </section>
  );
}
