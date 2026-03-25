/* Purpose: Normalize chain-update ordering checks so out-of-order events trigger resync. */

function cloneEntries(entries) {
  return entries.map((entry) => structuredClone(entry));
}

/**
 * Create ordering helpers for spectator-chain updates.
 */
export function createSpectatorChainOrdering() {
  return {
    applyUpdate({ currentEntries = [], entry }) {
      const expectedEntryIndex = currentEntries.length;

      if (!entry || !Number.isInteger(entry.entryIndex) || entry.entryIndex < 0) {
        return {
          nextEntries: cloneEntries(currentEntries),
          shouldResync: true
        };
      }

      if (entry.entryIndex < expectedEntryIndex) {
        const existingEntry = currentEntries[entry.entryIndex] ?? null;
        const isDuplicate =
          existingEntry &&
          existingEntry.entryIndex === entry.entryIndex &&
          existingEntry.playerName === entry.playerName;

        return {
          nextEntries: cloneEntries(currentEntries),
          shouldResync: !isDuplicate
        };
      }

      if (entry.entryIndex > expectedEntryIndex) {
        return {
          nextEntries: cloneEntries(currentEntries),
          shouldResync: true
        };
      }

      return {
        nextEntries: [...cloneEntries(currentEntries), structuredClone(entry)],
        shouldResync: false
      };
    }
  };
}

