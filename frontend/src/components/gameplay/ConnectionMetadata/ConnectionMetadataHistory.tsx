/* Purpose: Render stored UC-36 connection metadata history so players can review the same accepted snapshot later. */
import React from 'react';
import type { ConnectionMetadataHistoryResponse } from '../../../services/connectionMetadataClient';

export interface ConnectionMetadataHistoryProps {
  history?: ConnectionMetadataHistoryResponse | null;
}

function renderValue(primaryValue: string | null, fallbackValue: string | null = null) {
  return primaryValue ?? fallbackValue ?? 'Unavailable';
}

export function ConnectionMetadataHistory({
  history = null
}: ConnectionMetadataHistoryProps) {
  if (!history) {
    return (
      <section data-testid="connection-metadata-history-idle">
        <p>Select an accepted connection to review its stored metadata snapshot.</p>
      </section>
    );
  }

  return (
    <section data-testid="connection-metadata-history">
      <p>Stored accepted context</p>
      <dl>
        <div>
          <dt>Team</dt>
          <dd>{renderValue(history.primaryMetadata.teamDisplayName, history.primaryMetadata.teamId)}</dd>
        </div>
        <div>
          <dt>Season</dt>
          <dd>{renderValue(history.primaryMetadata.seasonLabel)}</dd>
        </div>
        <div>
          <dt>Game Type</dt>
          <dd>{history.primaryMetadata.gameType?.replace('_', ' ') ?? 'Unavailable'}</dd>
        </div>
      </dl>
      <p>Additional valid contexts: {history.alternateContextCount}</p>
      {history.transparencyNotice ? <p>{history.transparencyNotice}</p> : null}
      {history.matchesLiveAcceptedSnapshot ? (
        <p data-testid="connection-metadata-history-match">Matches the live accepted snapshot.</p>
      ) : null}
    </section>
  );
}
