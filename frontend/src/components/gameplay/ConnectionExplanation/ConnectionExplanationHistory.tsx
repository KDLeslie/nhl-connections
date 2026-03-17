/* Purpose: Render stored UC-39 connection explanation history snapshots for replay review. */
import React from 'react';
import type { ConnectionExplanationHistoryResponse } from '../../../services/connectionExplanationClient';

export interface ConnectionExplanationHistoryProps {
  history?: ConnectionExplanationHistoryResponse | null;
}

function renderValue(primaryValue: string | null, fallbackValue: string | null = null) {
  return primaryValue ?? fallbackValue ?? 'Unavailable';
}

function formatGameType(gameType: string | null) {
  return gameType ? gameType.replace('_', ' ') : 'Unavailable';
}

export function ConnectionExplanationHistory({
  history = null
}: ConnectionExplanationHistoryProps) {
  if (!history) {
    return (
      <section data-testid="connection-explanation-history-idle">
        <p>Select an accepted connection to review its stored explanation snapshot.</p>
      </section>
    );
  }

  return (
    <section data-testid="connection-explanation-history">
      <p>Stored accepted explanation</p>
      {history.primaryExplanation.explanationText ? (
        <p>{history.primaryExplanation.explanationText}</p>
      ) : (
        <p>Detailed explanation text was unavailable at acceptance time.</p>
      )}
      <dl>
        <div>
          <dt>Team</dt>
          <dd>
            {renderValue(
              history.primaryExplanation.teamDisplayName,
              history.primaryExplanation.teamId
            )}
          </dd>
        </div>
        <div>
          <dt>Season</dt>
          <dd>{renderValue(history.primaryExplanation.seasonLabel)}</dd>
        </div>
        <div>
          <dt>Game Type</dt>
          <dd>{formatGameType(history.primaryExplanation.gameType)}</dd>
        </div>
      </dl>
      <p>Additional supporting records: {history.additionalSupportingRecordCount}</p>
      {history.transparencyWarning ? <p>{history.transparencyWarning}</p> : null}
      {history.matchesLiveAcceptedSnapshot ? (
        <p data-testid="connection-explanation-history-match">Matches the live accepted snapshot.</p>
      ) : null}
    </section>
  );
}
