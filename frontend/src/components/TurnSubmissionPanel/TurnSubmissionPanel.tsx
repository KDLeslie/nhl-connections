/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Render UC-06 turn submission input, ambiguity selection, and status feedback controls. */
import React, { useMemo, useState } from 'react';
import { TURN_REASON_COPY, TURN_STATUS_COPY } from '../../constants/turnCopy';
import type { MatchSessionContext } from '../../services/connectionValidationApi';
import {
  resolveTurnSubmissionAmbiguity,
  submitTurnSubmission,
  type TurnSubmissionResult
} from '../../services/turnSubmission';

export interface TurnSubmissionPanelProps {
  initialCurrentPlayerId?: string;
  initialTurnId?: string;
  matchId: string;
  onResult?: (result: TurnSubmissionResult) => void;
  sessionContext: MatchSessionContext;
}

function buildSubmissionId() {
  return `submission-${Date.now()}`;
}

function firstErrorMessage(result: Extract<TurnSubmissionResult, { kind: 'rejected' }>) {
  const firstError = Array.isArray(result.errors) ? result.errors[0] : null;
  if (!firstError) {
    return TURN_STATUS_COPY.rejected;
  }

  return TURN_REASON_COPY[firstError.reasonCode] ?? firstError.message;
}

function buildPriorOccurrenceMessage(result: Extract<TurnSubmissionResult, { kind: 'rejected' }>) {
  const firstError = Array.isArray(result.errors) ? result.errors[0] : null;
  if (!firstError) {
    return null;
  }

  const priorChainEntryId = firstError.priorChainEntryId;
  const priorOrderIndex = firstError.priorOrderIndex;
  const hasEntryId = typeof priorChainEntryId === 'string' && priorChainEntryId.length > 0;
  const hasOrderIndex = typeof priorOrderIndex === 'number';

  if (!hasEntryId && !hasOrderIndex) {
    return null;
  }

  if (hasEntryId && hasOrderIndex) {
    return `Previously used at ${priorChainEntryId} (position ${priorOrderIndex + 1}).`;
  }

  if (hasEntryId) {
    return `Previously used at ${priorChainEntryId}.`;
  }

  if (hasOrderIndex) {
    return `Previously used at position ${priorOrderIndex + 1}.`;
  }

  return null;
}

/**
 * Render the turn-submission panel.
 */
export function TurnSubmissionPanel({
  initialCurrentPlayerId,
  initialTurnId = 'turn-1',
  matchId,
  onResult,
  sessionContext
}: TurnSubmissionPanelProps) {
  const [submissionText, setSubmissionText] = useState('');
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [turnId, setTurnId] = useState(initialTurnId);
  const [currentPlayerId, setCurrentPlayerId] = useState(initialCurrentPlayerId ?? null);
  const [result, setResult] = useState<TurnSubmissionResult | null>(null);
  const [requestErrorMessage, setRequestErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const statusMessage = useMemo(() => {
    if (requestErrorMessage) {
      return requestErrorMessage;
    }

    if (!result) {
      return 'Submit a teammate name to validate and advance the turn.';
    }

    if (result.kind === 'rejected') {
      return firstErrorMessage(result);
    }

    return TURN_STATUS_COPY[result.validationStatus] ?? TURN_STATUS_COPY.rejected;
  }, [requestErrorMessage, result]);

  const priorOccurrenceMessage = useMemo(() => {
    if (!result || result.kind !== 'rejected') {
      return null;
    }

    return buildPriorOccurrenceMessage(result);
  }, [result]);

  async function handleSubmit() {
    setIsSubmitting(true);
    setRequestErrorMessage(null);
    const nextSubmissionId = submissionId ?? buildSubmissionId();

    try {
      const nextResult = await submitTurnSubmission(
        matchId,
        {
          submissionId: nextSubmissionId,
          submittedPlayerText: submissionText,
          turnId
        },
        sessionContext
      );

      setSubmissionId(nextResult.kind === 'ambiguous' ? nextSubmissionId : null);
      setResult(nextResult);

      if (nextResult.kind === 'accepted') {
        setCurrentPlayerId(nextResult.canonicalPlayerId);
      }

      if (
        nextResult.kind === 'rejected' &&
        typeof nextResult.expectedTurnId === 'string' &&
        nextResult.expectedTurnId.trim().length > 0
      ) {
        setTurnId(nextResult.expectedTurnId);
      }

      onResult?.(nextResult);
    } catch (error) {
      setRequestErrorMessage(
        error instanceof Error
          ? error.message
          : 'Turn submission failed unexpectedly. Please retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResolveAmbiguity(activeSubmissionId: string, candidateId: string) {
    setIsSubmitting(true);
    setRequestErrorMessage(null);
    try {
      const nextResult = await resolveTurnSubmissionAmbiguity(
        matchId,
        activeSubmissionId,
        {
          candidateId
        },
        sessionContext
      );

      setSubmissionId(null);
      setResult(nextResult);
      onResult?.(nextResult);
    } catch (error) {
      setRequestErrorMessage(
        error instanceof Error
          ? error.message
          : 'Ambiguity resolution failed unexpectedly. Please retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-live="polite" data-testid="turn-submission-panel">
      <h3>Submit Teammate</h3>
      <label htmlFor="turn-submission-input">Player name</label>
      <input
        id="turn-submission-input"
        maxLength={60}
        onChange={(event) => setSubmissionText(event.target.value)}
        placeholder="Enter NHL player name"
        type="text"
        value={submissionText}
      />
      <button
        disabled={isSubmitting || submissionText.trim().length === 0}
        onClick={() => {
          void handleSubmit();
        }}
        type="button"
      >
        Submit
      </button>

      <p data-testid="turn-submission-current-player">
        Current player seed: {currentPlayerId ?? 'awaiting sync'}
      </p>
      <p data-testid="turn-submission-status">{statusMessage}</p>
      {priorOccurrenceMessage ? (
        <p data-testid="turn-submission-prior-occurrence">{priorOccurrenceMessage}</p>
      ) : null}

      {result?.kind === 'ambiguous' && submissionId ? (
        <div data-testid="turn-submission-ambiguity">
          <p>Select the correct player identity:</p>
          {result.disambiguation.candidates.map((candidate) => (
            <button
              key={candidate.candidateId}
              onClick={() => {
                void handleResolveAmbiguity(submissionId, candidate.candidateId);
              }}
              type="button"
            >
              {candidate.displayName} · {candidate.teamDisplayName} · {candidate.seasonLabel}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
