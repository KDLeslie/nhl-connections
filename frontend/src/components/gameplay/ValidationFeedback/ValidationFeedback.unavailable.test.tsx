/* Purpose: Verify temporary-unavailable UC-35 feedback preserves retry guidance and evidence-panel loading copy. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ValidationFeedback } from './ValidationFeedback';

describe('ValidationFeedback unavailable state', () => {
  it('renders recovery guidance and loading evidence state when validation is unavailable', () => {
    render(
      <ValidationFeedback
        evidencePanelState={{
          errorMessage: null,
          evidence: null,
          isLoading: true,
          isOpen: true,
          submissionId: 'submission-unavailable'
        }}
        result={{
          kind: 'validation_unavailable',
          message:
            'NHL validation is temporarily unavailable. Match progress is unchanged and you can resubmit once service recovers.',
          reasonCode: 'nhl_validation_temporarily_unavailable',
          retryContext: {
            retryMode: 'auto_retry_then_manual',
            stateExpectation: 'match_progress_unchanged'
          },
          stateChanged: false,
          submissionId: 'submission-unavailable',
          turnAdvanced: false
        }}
      />
    );

    expect(screen.getByText(/real nhl validation is temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/match progression stays unchanged/i)).toBeInTheDocument();
    expect(screen.getByText(/loading evidence reference/i)).toBeInTheDocument();
  });
});
