/* Purpose: Render the current UC-42 turn owner and timer state with authoritative sync status messaging. */
import React from 'react';

export interface TurnTimerSyncPanelProps {
  state: {
    connectionState: 'connected' | 'reconnecting' | 'disconnected';
    syncState: 'in_sync' | 'resyncing' | 'disconnected_sync_lost';
    timerRemainingMs: number;
    turnOwnerId: string | null;
  };
}

function formatSeconds(timerRemainingMs: number) {
  return Math.max(0, Math.ceil(timerRemainingMs / 1000));
}

export function TurnTimerSyncPanel({ state }: TurnTimerSyncPanelProps) {
  return (
    <section data-testid="turn-timer-sync-panel">
      <h2>Live Turn Sync</h2>
      <p data-testid="turn-timer-sync-owner">
        Turn owner: {state.turnOwnerId ?? 'Waiting for authoritative sync'}
      </p>
      <p data-testid="turn-timer-sync-timer">{formatSeconds(state.timerRemainingMs)}s remaining</p>
      <p data-testid="turn-timer-sync-status">
        {state.syncState === 'in_sync'
          ? 'Authoritative state is synchronized.'
          : state.syncState === 'resyncing'
            ? 'State is resynchronizing after a connection interruption.'
            : 'Live sync is unavailable until reconnect or rejoin completes.'}
      </p>
      <p data-testid="turn-timer-sync-connection">Connection: {state.connectionState}</p>
    </section>
  );
}
