/* Purpose: Render one chain entry row with newest emphasis and submitter metadata. */
import React from 'react';
import type { ChainEntryView } from '../../services/chain/chainViewState';

export interface ChainEntryRowProps {
  entry: ChainEntryView;
  isNewest: boolean;
  onShowDetail?: (entry: ChainEntryView) => void;
}

/**
 * Render one read-only chain entry row.
 */
export function ChainEntryRow({
  entry,
  isNewest,
  onShowDetail
}: ChainEntryRowProps) {
  return (
    <li
      aria-current={isNewest ? 'true' : undefined}
      data-newest={isNewest ? 'true' : 'false'}
      data-testid="chain-entry-row"
    >
      <p>
        <strong>{entry.displayName}</strong>
        {isNewest ? <span data-testid="chain-entry-newest-badge"> Newest</span> : null}
      </p>
      <p data-testid="chain-entry-submitter">
        Submitted by {entry.submittedByParticipantId ?? 'unknown participant'}
      </p>
      <p>Order #{entry.orderIndex + 1}</p>
      {onShowDetail ? (
        <button
          onClick={() => onShowDetail(entry)}
          type="button"
        >
          View details
        </button>
      ) : null}
    </li>
  );
}
