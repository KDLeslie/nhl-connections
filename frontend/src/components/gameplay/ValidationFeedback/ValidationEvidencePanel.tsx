/* Purpose: Present the recorded UC-35 evidence reference that justified an accepted connection. */
import React from 'react';
import type { ValidationEvidenceReference } from '../../../services/connectionValidationApi';

export interface ValidationEvidencePanelProps {
  errorMessage?: string | null;
  evidence?: ValidationEvidenceReference | null;
  isLoading?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
}

export function ValidationEvidencePanel({
  errorMessage = null,
  evidence = null,
  isLoading = false,
  isOpen = false,
  onClose
}: ValidationEvidencePanelProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <aside aria-label="Validation Evidence" className="validation-evidence-panel">
      <div className="validation-evidence-panel__header">
        <div>
          <p className="validation-feedback__eyebrow">Evidence Review</p>
          <h3>Accepted NHL Evidence</h3>
        </div>
        <button onClick={onClose} type="button">
          Close
        </button>
      </div>

      {isLoading ? <p>Loading evidence reference...</p> : null}
      {!isLoading && errorMessage ? <p role="alert">{errorMessage}</p> : null}

      {!isLoading && evidence ? (
        <dl>
          <div>
            <dt>Accepted player</dt>
            <dd>{evidence.acceptedPlayerId}</dd>
          </div>
          <div>
            <dt>Team</dt>
            <dd>{evidence.teamDisplayName ?? evidence.teamId}</dd>
          </div>
          <div>
            <dt>Season</dt>
            <dd>{evidence.seasonLabel}</dd>
          </div>
          <div>
            <dt>Game type</dt>
            <dd>{evidence.gameType.replace('_', ' ')}</dd>
          </div>
          <div>
            <dt>Recorded at</dt>
            <dd>{new Date(evidence.recordedAt).toLocaleString('en-CA')}</dd>
          </div>
        </dl>
      ) : null}
    </aside>
  );
}
