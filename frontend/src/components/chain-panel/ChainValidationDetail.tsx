/* Purpose: Render optional validation evidence details for one selected chain link. */
import React from 'react';
import type { ChainEntryView } from '../../services/chain/chainViewState';

export interface ChainValidationDetailProps {
  entry: ChainEntryView | null;
}

/**
 * Render validation details for the selected chain entry, or a fallback when unavailable.
 */
export function ChainValidationDetail({ entry }: ChainValidationDetailProps) {
  if (!entry) {
    return null;
  }

  if (!entry.validationDetail) {
    return (
      <section data-testid="chain-validation-detail" role="note">
        <p>Details unavailable for this link.</p>
      </section>
    );
  }

  return (
    <section data-testid="chain-validation-detail" role="note">
      <h3>Validation Detail</h3>
      <p>
        Team: <strong>{entry.validationDetail.teamName ?? 'Unknown team'}</strong>
      </p>
      <p>
        Season: <strong>{entry.validationDetail.seasonRange ?? 'Unknown season'}</strong>
      </p>
      <p>
        Game Type: <strong>{entry.validationDetail.gameType ?? 'Unknown type'}</strong>
      </p>
      <p>
        Source: <strong>{entry.validationDetail.source ?? 'Unknown source'}</strong>
      </p>
    </section>
  );
}
