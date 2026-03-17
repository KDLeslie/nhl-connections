/* Purpose: Render accepted, rejected, ambiguous, and unavailable UC-35 feedback with evidence review. */
import React from 'react';
import type { ConnectionValidationResult } from '../../../services/connectionValidationApi';
import { getAcceptedConnectionMetadata } from '../../../services/connectionMetadataClient';
import type { ConnectionValidationPanelState } from '../../../state/connectionValidationStore';
import { ConnectionMetadata } from '../ConnectionMetadata';
import { ValidationEvidencePanel } from './ValidationEvidencePanel';

export interface ValidationFeedbackProps {
  evidencePanelState?: ConnectionValidationPanelState;
  onCloseEvidence?: () => void;
  onOpenEvidence?: (submissionId: string) => void;
  result?: ConnectionValidationResult | null;
}

function renderResultBody(
  result: ConnectionValidationResult,
  onOpenEvidence?: (submissionId: string) => void
) {
  if (result.kind === 'accepted') {
    const metadata = getAcceptedConnectionMetadata(result);

    return (
      <div data-testid="validation-feedback-accepted">
        <p className="validation-feedback__eyebrow">Connection Accepted</p>
        <h2>Real NHL evidence confirmed this connection.</h2>
        <ConnectionMetadata metadata={metadata} />
        {onOpenEvidence ? (
          <button onClick={() => onOpenEvidence(result.submissionId)} type="button">
            Review evidence
          </button>
        ) : null}
      </div>
    );
  }

  if (result.kind === 'rejected') {
    return (
      <div data-testid="validation-feedback-rejected">
        <p className="validation-feedback__eyebrow">Connection Rejected</p>
        <h2>No qualifying NHL overlap was found.</h2>
        <p>{result.message}</p>
      </div>
    );
  }

  if (result.kind === 'ambiguous') {
    return (
      <div data-testid="validation-feedback-ambiguous">
        <p className="validation-feedback__eyebrow">Identity Unresolved</p>
        <h2>Validation is blocked until the player identity is unambiguous.</h2>
        <p>
          No single canonical NHL player identity could be confirmed for this submission before{' '}
          {new Date(result.disambiguation.expiresAt).toLocaleString('en-CA')}.
        </p>
        {result.disambiguation.candidates.length > 0 ? (
          <ul>
            {result.disambiguation.candidates.map((candidate) => (
              <li key={candidate.canonicalPlayerId}>{candidate.displayName}</li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }

  return (
    <div data-testid="validation-feedback-unavailable">
      <p className="validation-feedback__eyebrow">Validation Unavailable</p>
      <h2>Real NHL validation is temporarily unavailable.</h2>
      <p>{result.message}</p>
      <p>Retry once service recovers. Match progression stays unchanged for this attempt.</p>
    </div>
  );
}

export function ValidationFeedback({
  evidencePanelState,
  onCloseEvidence,
  onOpenEvidence,
  result = null
}: ValidationFeedbackProps) {
  if (!result) {
    return (
      <section className="validation-feedback" data-testid="validation-feedback-idle">
        <p>Submit a player name to receive authoritative validation feedback.</p>
      </section>
    );
  }

  return (
    <section className="validation-feedback">
      {renderResultBody(result, onOpenEvidence)}
      <ValidationEvidencePanel
        errorMessage={evidencePanelState?.errorMessage ?? null}
        evidence={evidencePanelState?.evidence ?? null}
        isLoading={evidencePanelState?.isLoading ?? false}
        isOpen={evidencePanelState?.isOpen ?? false}
        onClose={onCloseEvidence}
      />
    </section>
  );
}
