/* Purpose: Render UC-15 reviewable in-match powerup feedback history entries in authoritative order. */

import React from 'react';
import type { MatchPowerupFeedbackHistoryEntry } from '../../../services/matchPowerupFeedbackTypes';

export interface PowerupHistoryPanelProps {
  entries: MatchPowerupFeedbackHistoryEntry[];
}

/**
 * Render the in-match feedback history panel.
 */
export function PowerupHistoryPanel({ entries }: PowerupHistoryPanelProps) {
  if (entries.length === 0) {
    return (
      <section className="powerup-history-panel" data-testid="powerup-history-panel">
        <p data-testid="powerup-history-empty">No powerup feedback recorded yet.</p>
      </section>
    );
  }

  return (
    <section className="powerup-history-panel" data-testid="powerup-history-panel">
      <ul data-testid="powerup-history-list">
        {entries.map((entry) => (
          <li key={entry.historyEntryId} data-testid="powerup-history-item">
            <strong>{entry.powerupId}</strong>: {entry.historySummary}
          </li>
        ))}
      </ul>
    </section>
  );
}
