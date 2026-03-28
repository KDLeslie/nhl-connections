/* Purpose: Verify structured UC-30 submission rejections render the required corrective guidance and unchanged-progress notice. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SubmissionErrorBanner } from './SubmissionErrorBanner';

describe('SubmissionErrorBanner', () => {
  it('renders nothing when no rejection error is present', () => {
    const { container } = render(<SubmissionErrorBanner error={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders structured rejection details and unchanged-progress messaging', () => {
    render(
      <SubmissionErrorBanner
        error={{
          kind: 'rejected',
          message: 'That player is not a teammate of the current skater.',
          nextStep: 'submit_valid_teammate',
          progressUnchanged: true,
          reasonCategory: 'not_teammate',
          stateChanged: false,
          submissionOutcome: 'rejected_not_teammate'
        }}
      />
    );

    expect(screen.getByTestId('practice-submission-error')).toHaveTextContent(
      /that player is not a teammate/i
    );
    expect(screen.getByText(/reason:/i)).toHaveTextContent(/not teammate/i);
    expect(screen.getByText(/next step:/i)).toHaveTextContent(/submit valid teammate/i);
    expect(screen.getByText(/current progress is unchanged/i)).toBeInTheDocument();
  });
});
