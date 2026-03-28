/* Purpose: Present structured UC-30 rejection feedback while confirming unchanged progress. */
import React from 'react';
import type { PracticeRejectedSubmissionResult } from '../../../services/practice/singlePlayerPracticeClient';

export interface SubmissionErrorBannerProps {
  error: PracticeRejectedSubmissionResult | null;
}

/**
 * Turn a contract enum value into readable banner copy.
 */
function humanize(value: string) {
  return value.replace(/_/gu, ' ');
}

/**
 * Render one structured rejection banner for an invalid single-player practice submission.
 */
export function SubmissionErrorBanner({ error }: SubmissionErrorBannerProps) {
  if (!error) {
    return null;
  }

  return (
    <section className="practice-error-banner" data-testid="practice-submission-error" role="alert">
      <h2>Submission Rejected</h2>
      <p>{error.message}</p>
      <p>
        Reason: <strong>{humanize(error.reasonCategory)}</strong>
      </p>
      <p>
        Next step: <strong>{humanize(error.nextStep)}</strong>
      </p>
      <p>Your current progress is unchanged.</p>
    </section>
  );
}
