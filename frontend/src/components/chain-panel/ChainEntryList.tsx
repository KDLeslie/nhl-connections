/* Purpose: Render ordered chain rows with long-chain collapse and expansion controls. */
import React, { useMemo, useState } from 'react';
import {
  CHAIN_COLLAPSE_THRESHOLD,
  shouldCollapseEntries,
  type ChainEntryView
} from '../../services/chain/chainViewState';
import { ChainEntryRow } from './ChainEntryRow';

export interface ChainEntryListProps {
  collapseThreshold?: number;
  entries: ChainEntryView[];
  onSelectEntry?: (entry: ChainEntryView) => void;
}

/**
 * Render ordered chain entries and allow expansion of older entries when long.
 */
export function ChainEntryList({
  collapseThreshold = CHAIN_COLLAPSE_THRESHOLD,
  entries,
  onSelectEntry
}: ChainEntryListProps) {
  const [showOlderEntries, setShowOlderEntries] = useState(false);
  const shouldCollapse = shouldCollapseEntries(entries, collapseThreshold);

  const visibleEntries = useMemo(() => {
    if (!shouldCollapse || showOlderEntries) {
      return entries;
    }

    return entries.slice(-collapseThreshold);
  }, [collapseThreshold, entries, shouldCollapse, showOlderEntries]);

  const hiddenEntryCount = shouldCollapse ? entries.length - visibleEntries.length : 0;

  return (
    <section data-testid="chain-entry-list">
      {shouldCollapse ? (
        <button
          onClick={() => setShowOlderEntries((current) => !current)}
          type="button"
        >
          {showOlderEntries
            ? 'Show newest entries only'
            : `Show older entries (${hiddenEntryCount} hidden)`}
        </button>
      ) : null}

      <ol>
        {visibleEntries.map((entry) => (
          <ChainEntryRow
            entry={entry}
            isNewest={entry.orderIndex === entries.length - 1}
            key={entry.entryId}
            onShowDetail={onSelectEntry}
          />
        ))}
      </ol>
    </section>
  );
}
