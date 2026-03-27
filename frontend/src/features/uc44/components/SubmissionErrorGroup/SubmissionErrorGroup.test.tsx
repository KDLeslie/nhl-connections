/* Purpose: Verify SubmissionErrorGroup renders each UC-44 error message with its guidance. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SubmissionErrorGroup } from './SubmissionErrorGroup';

describe('SubmissionErrorGroup', () => {
  it('renders each error row in the active group', () => {
    render(
      <SubmissionErrorGroup
        group={{
          dismissAtMs: Date.now() + 3_000,
          dismissalTimerRestarted: true,
          errors: [
            {
              message: 'Player not found: Conor McDvid.',
              nextStep: 'Check the spelling and submit again.',
              reasonCode: 'player_not_recognized'
            },
            {
              message: 'Duplicate submission: Connor McDavid has already been used in this match.',
              nextStep: 'Choose a different player.',
              reasonCode: 'duplicate_player_in_chain'
            }
          ],
          messageAutoDismissSeconds: 3,
          messageGroupId: 'group-1',
          replacedPriorMessageGroup: false,
          replacedPriorMessageGroupId: null,
          submissionId: 'submission-1',
          validationStatus: 'rejected'
        }}
      />
    );

    expect(screen.getByTestId('submission-error-group-heading')).toHaveTextContent(/invalid submission/i);
    expect(screen.getAllByTestId('submission-error-item')).toHaveLength(2);
    expect(screen.getByText(/check the spelling/i)).toBeInTheDocument();
    expect(screen.getByText(/choose a different player/i)).toBeInTheDocument();
  });

  it('renders safely when errors is not an array', () => {
    render(
      <SubmissionErrorGroup
        group={{
          dismissAtMs: Date.now() + 3_000,
          dismissalTimerRestarted: false,
          errors: {} as unknown as Array<{
            message: string;
            reasonCode: string;
          }>,
          messageAutoDismissSeconds: 3,
          messageGroupId: 'group-non-array',
          replacedPriorMessageGroup: false,
          replacedPriorMessageGroupId: null,
          submissionId: 'submission-non-array',
          validationStatus: 'rejected'
        }}
      />
    );

    expect(screen.getByTestId('submission-error-group-heading')).toBeInTheDocument();
    expect(screen.queryAllByTestId('submission-error-item')).toHaveLength(0);
  });
});
