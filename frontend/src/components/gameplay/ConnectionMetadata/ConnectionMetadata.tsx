/* Purpose: Render UC-36 primary accepted-connection metadata plus any loaded alternate valid contexts. */
import React from 'react';
import type {
  AlternateConnectionMetadata,
  LiveAcceptedConnectionMetadata
} from '../../../services/connectionMetadataClient';

export interface ConnectionMetadataAlternateState {
  contexts: AlternateConnectionMetadata[] | null;
  errorMessage: string | null;
  isLoading: boolean;
  isOpen: boolean;
}

export interface ConnectionMetadataProps {
  alternateContextsState?: ConnectionMetadataAlternateState;
  metadata: LiveAcceptedConnectionMetadata;
  onLoadAlternateContexts?: () => void;
}

function formatGameType(gameType: LiveAcceptedConnectionMetadata['primaryMetadata']['gameType']) {
  return gameType ? gameType.replace('_', ' ') : 'Unavailable';
}

function formatMissingFields(missingFields: string[]) {
  return missingFields.map((fieldName) => (fieldName === 'game_type' ? 'game type' : fieldName));
}

function renderValue(primaryValue: string | null, fallbackValue: string | null = null) {
  return primaryValue ?? fallbackValue ?? 'Unavailable';
}

export function ConnectionMetadata({
  alternateContextsState,
  metadata,
  onLoadAlternateContexts
}: ConnectionMetadataProps) {
  const missingFields = formatMissingFields(metadata.primaryMetadata.missingFields);
  const showAlternateButton =
    metadata.alternateContextCount > 0 && typeof onLoadAlternateContexts === 'function';

  return (
    <section aria-label="Accepted connection metadata" data-testid="connection-metadata">
      <dl>
        <div>
          <dt>Team</dt>
          <dd>{renderValue(metadata.primaryMetadata.teamDisplayName, metadata.primaryMetadata.teamId)}</dd>
        </div>
        <div>
          <dt>Season</dt>
          <dd>{renderValue(metadata.primaryMetadata.seasonLabel)}</dd>
        </div>
        <div>
          <dt>Game Type</dt>
          <dd>{formatGameType(metadata.primaryMetadata.gameType)}</dd>
        </div>
      </dl>

      {metadata.transparencyNotice ? (
        <p data-testid="connection-metadata-transparency">{metadata.transparencyNotice}</p>
      ) : null}

      {missingFields.length > 0 ? (
        <p data-testid="connection-metadata-missing-fields">
          Missing metadata: {missingFields.join(', ')}.
        </p>
      ) : null}

      {showAlternateButton ? (
        <button onClick={onLoadAlternateContexts} type="button">
          Review {metadata.alternateContextCount} other valid context
          {metadata.alternateContextCount === 1 ? '' : 's'}
        </button>
      ) : null}

      {alternateContextsState?.isLoading ? (
        <p data-testid="connection-metadata-alternates-loading">Loading additional contexts...</p>
      ) : null}

      {alternateContextsState?.errorMessage ? (
        <p data-testid="connection-metadata-alternates-error">{alternateContextsState.errorMessage}</p>
      ) : null}

      {alternateContextsState?.isOpen && alternateContextsState.contexts?.length === 0 ? (
        <p data-testid="connection-metadata-alternates-empty">No additional valid contexts.</p>
      ) : null}

      {alternateContextsState?.contexts && alternateContextsState.contexts.length > 0 ? (
        <ul data-testid="connection-metadata-alternates-list">
          {alternateContextsState.contexts.map((context, index) => (
            <li
              className="connection-supporting-record connection-supporting-record--secondary"
              key={`${context.teamId}-${context.seasonLabel}-${context.gameType}-${index}`}
            >
              {renderValue(context.teamDisplayName, context.teamId)} | {context.seasonLabel} |{' '}
              {context.gameType.replace('_', ' ')}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
