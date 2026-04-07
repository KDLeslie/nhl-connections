/* Purpose: Create and order UC-15 in-match powerup history entries from authoritative feedback outcomes. */

import { randomUUID } from 'node:crypto';
import { createPowerupHistoryEntry } from '../../models/matchPowerups/powerupHistoryEntry.js';

/**
 * Create the history-entry helper service for UC-15.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createPowerupHistoryService({ clock }) {
  return {
    /**
     * Create one history entry for a feedback outcome.
     * @param {{
     *   feedbackOutcomeId: string,
     *   historySummary: string,
     *   initiatingParticipantId: string,
     *   initiatingParticipantDisplayName?: string,
     *   matchId: string,
     *   outcomeType: 'full_effect' | 'partial_effect' | 'fallback_recovered',
     *   powerupId: string
     * }} input
     */
    createEntry(input) {
      return createPowerupHistoryEntry({
        ...input,
        historyEntryId: `history-${randomUUID()}`,
        recordedAt: clock.now().toISOString()
      });
    },
    /**
     * Return history entries sorted by recording timestamp then entry id.
     * @param {Array<ReturnType<typeof createPowerupHistoryEntry>>} entries
     */
    sortEntries(entries) {
      return [...entries].sort((left, right) => {
        if (left.recordedAt === right.recordedAt) {
          return left.historyEntryId.localeCompare(right.historyEntryId);
        }

        return left.recordedAt.localeCompare(right.recordedAt);
      });
    }
  };
}
