/* Purpose: Render ordered chain rows with long-chain collapse and expansion controls. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHAIN_COLLAPSE_THRESHOLD,
  shouldCollapseEntries,
  type ChainEntryView
} from '../../services/chain/chainViewState';
import { ChainEntryRow } from './ChainEntryRow';

export interface ChainEntryListProps {
  collapseThreshold?: number;
  entries: ChainEntryView[];
}

/**
 * Render ordered chain entries and allow expansion of older entries when long.
 */
export function ChainEntryList({
  collapseThreshold = CHAIN_COLLAPSE_THRESHOLD,
  entries
}: ChainEntryListProps) {
  const [showOlderEntries, setShowOlderEntries] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const previousEntryCountRef = useRef(entries.length);
  const shouldCollapse = shouldCollapseEntries(entries, collapseThreshold);

  const visibleEntries = useMemo(() => {
    if (!shouldCollapse || showOlderEntries) {
      return entries;
    }

    return entries.slice(-collapseThreshold);
  }, [collapseThreshold, entries, shouldCollapse, showOlderEntries]);

  const hiddenEntryCount = shouldCollapse ? entries.length - visibleEntries.length : 0;

  useEffect(() => {
    const hasNewEntry = entries.length > previousEntryCountRef.current;
    if (hasNewEntry && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }

    previousEntryCountRef.current = entries.length;
  }, [entries.length, visibleEntries]);

  return (
    <section className="chain-entry-list" data-testid="chain-entry-list">
      {shouldCollapse ? (
        <button
          className="chain-entry-list-toggle"
          onClick={() => setShowOlderEntries((current) => !current)}
          type="button"
        >
          {showOlderEntries
            ? 'Show newest entries only'
            : `Show older entries (${hiddenEntryCount} hidden)`}
        </button>
      ) : null}

      <div className="chain-entry-list-scroll" ref={scrollContainerRef}>
        <ol className="chain-entry-list-items">
          {visibleEntries.map((entry) => {
            const isNewest = entry.orderIndex === entries.length - 1;
            return (
              <ChainEntryRow
                attachmentSlotId={`chain-entry-attachment-${entry.entryId}`}
                entry={entry}
                isNewest={isNewest}
                key={entry.entryId}
              />
            );
          })}
        </ol>
      </div>
    </section>
  );
}
