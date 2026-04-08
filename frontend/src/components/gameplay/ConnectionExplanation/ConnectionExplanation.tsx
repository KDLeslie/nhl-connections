/* Purpose: Render UC-39 accepted-connection explanations, rejected feedback boundaries, and supporting-record review states. */
import React from 'react';
import type {
  LiveAcceptedConnectionExplanation,
  SupportingConnectionExplanationRecord
} from '../../../services/connectionExplanationClient';

export interface ConnectionExplanationSupportingRecordsState {
  errorMessage: string | null;
  isLoading: boolean;
  isOpen: boolean;
  supportingRecords: SupportingConnectionExplanationRecord[] | null;
}

export interface ConnectionExplanationProps {
  explanation?: LiveAcceptedConnectionExplanation | null;
  invalidFeedbackMessage?: string | null;
  onLoadSupportingRecords?: () => void;
  supportingRecordsState?: ConnectionExplanationSupportingRecordsState;
}

function formatGameType(gameType: LiveAcceptedConnectionExplanation['primaryExplanation']['gameType']) {
  return gameType ? gameType.replace('_', ' ') : 'Unavailable';
}

function formatMissingFields(missingFields: string[]) {
  return missingFields.map((fieldName) => (fieldName === 'game_type' ? 'game type' : fieldName));
}

function renderValue(primaryValue: string | null, fallbackValue: string | null = null) {
  return primaryValue ?? fallbackValue ?? 'Unavailable';
}

function renderSupportingRecordLabel(supportingRecord: SupportingConnectionExplanationRecord) {
  if (supportingRecord.explanationText != null) {
    return supportingRecord.explanationText;
  }

  return `${renderValue(supportingRecord.teamDisplayName, supportingRecord.teamId)} | ${renderValue(
    supportingRecord.seasonLabel
  )} | ${formatGameType(supportingRecord.gameType)}`;
}

export function ConnectionExplanation({
  explanation = null,
  invalidFeedbackMessage = null,
  onLoadSupportingRecords,
  supportingRecordsState
}: ConnectionExplanationProps) {
  // FR-005/FR-006: rejected submissions render invalid feedback only with no accepted explanation UI.
  if (!explanation) {
    if (invalidFeedbackMessage) {
      return (
        <section data-testid="connection-explanation-rejected">
          <p className="validation-feedback__eyebrow">Connection Rejected</p>
          <p>{invalidFeedbackMessage}</p>
        </section>
      );
    }

    return (
      <section data-testid="connection-explanation-idle">
        <p>Submit a valid connection to view why it was accepted.</p>
      </section>
    );
  }

  const missingFields = formatMissingFields(explanation.primaryExplanation.missingFields);
  // FR-002 and FR-008: show primary explanation by default and allow optional additional-record review.
  const showSupportingButton =
    explanation.additionalSupportingRecordCount > 0 && typeof onLoadSupportingRecords === 'function';

  return (
    <section aria-label="Accepted connection explanation" data-testid="connection-explanation">
      <p className="validation-feedback__eyebrow">Connection Accepted</p>
      {explanation.primaryExplanation.explanationText ? (
        <p data-testid="connection-explanation-text">{explanation.primaryExplanation.explanationText}</p>
      ) : (
        <p data-testid="connection-explanation-text-unavailable">
          Detailed explanation text is currently unavailable.
        </p>
      )}
      <dl>
        <div>
          <dt>Team</dt>
          <dd>
            {renderValue(
              explanation.primaryExplanation.teamDisplayName,
              explanation.primaryExplanation.teamId
            )}
          </dd>
        </div>
        <div>
          <dt>Season</dt>
          <dd>{renderValue(explanation.primaryExplanation.seasonLabel)}</dd>
        </div>
        <div>
          <dt>Game Type</dt>
          <dd>{formatGameType(explanation.primaryExplanation.gameType)}</dd>
        </div>
      </dl>

      {explanation.transparencyWarning ? (
        <p data-testid="connection-explanation-warning">{explanation.transparencyWarning}</p>
      ) : null}

      {missingFields.length > 0 ? (
        <p data-testid="connection-explanation-missing-fields">
          Missing explanation fields: {missingFields.join(', ')}.
        </p>
      ) : null}

      {showSupportingButton ? (
        <button onClick={onLoadSupportingRecords} type="button">
          Review {explanation.additionalSupportingRecordCount} additional supporting record
          {explanation.additionalSupportingRecordCount === 1 ? '' : 's'}
        </button>
      ) : null}

      {supportingRecordsState?.isLoading ? (
        <p data-testid="connection-explanation-supporting-loading">
          Loading additional supporting records...
        </p>
      ) : null}

      {supportingRecordsState?.errorMessage ? (
        <p data-testid="connection-explanation-supporting-error">
          {supportingRecordsState.errorMessage}
        </p>
      ) : null}

      {supportingRecordsState?.isOpen &&
      supportingRecordsState.supportingRecords &&
      supportingRecordsState.supportingRecords.length === 0 ? (
        <p data-testid="connection-explanation-supporting-empty">
          No additional supporting records are available.
        </p>
      ) : null}

      {supportingRecordsState?.supportingRecords &&
      supportingRecordsState.supportingRecords.length > 0 ? (
        <ul data-testid="connection-explanation-supporting-list">
          <li className="connection-supporting-record connection-supporting-record--primary">
            Primary supporting record shown above.
          </li>
          {supportingRecordsState.supportingRecords.map((supportingRecord, index) => (
            <li
              className="connection-supporting-record connection-supporting-record--secondary"
              key={`${supportingRecord.teamId ?? 'none'}-${supportingRecord.seasonLabel ?? 'none'}-${
                supportingRecord.gameType ?? 'none'
              }-${index}`}
            >
              {/* v8 ignore next */}
              {renderSupportingRecordLabel(supportingRecord)}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
