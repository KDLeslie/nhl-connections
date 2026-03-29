/* Purpose: Render one UC-44 invalid-submission message group with separate reason rows and next-step guidance. */

import React from 'react';
import type { SubmissionErrorGroupViewState } from '../../state/submissionFeedbackSlice';

export interface SubmissionErrorGroupProps {
  group: SubmissionErrorGroupViewState;
}

/**
 * Render the active invalid-submission message group.
 */
export function SubmissionErrorGroup({ group }: SubmissionErrorGroupProps) {
  const errors = Array.isArray(group.errors) ? group.errors : [];

  return (
    <section
      aria-live="polite"
      data-testid="submission-error-group"
      role="alert"
    >
      <p data-testid="submission-error-group-heading">Invalid submission</p>
      {errors.map((error, index) => (
        <article data-testid="submission-error-item" key={`${group.submissionId}:${error.reasonCode}:${index}`}>
          <p>{error.message}</p>
          {error.nextStep ? <p>{error.nextStep}</p> : null}
        </article>
      ))}
    </section>
  );
}
