/* Purpose: Render explicit UC-42 stale-state and persistent-desync warnings when live sync falls behind authoritative state. */
import React from 'react';

export interface DesyncWarningPanelProps {
  persistentDesyncThresholdMs?: number;
  warning: string | null;
}

export function DesyncWarningPanel({
  persistentDesyncThresholdMs = 3000,
  warning
}: DesyncWarningPanelProps) {
  if (!warning) {
    return null;
  }

  return (
    <aside aria-live="assertive" data-testid="desync-warning-panel">
      <p>{warning}</p>
      <p>Persistent desync is classified after {persistentDesyncThresholdMs} ms.</p>
    </aside>
  );
}
