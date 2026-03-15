/* Purpose: Verify rejected and ambiguous UC-35 feedback states stay clear and non-advancing. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ValidationFeedback } from './ValidationFeedback';

describe('ValidationFeedback rejected and ambiguous states', () => {
  it('renders invalid-connection guidance for rejected submissions', () => {
    render(
      <ValidationFeedback
        result={{
          canonicalPlayerId: '8483512',
          kind: 'rejected',
          message: 'No qualifying NHL teammate overlap was found. Submit a different player name.',
          reasonCode: 'no_qualifying_teammate_overlap',
          stateChanged: false,
          submissionId: 'submission-rejected',
          turnAdvanced: false
        }}
      />
    );

    expect(screen.getByText(/no qualifying nhl overlap was found/i)).toBeInTheDocument();
    expect(screen.getByText(/submit a different player name/i)).toBeInTheDocument();
  });

  it('renders blocked ambiguity guidance and candidate options', () => {
    render(
      <ValidationFeedback
        result={{
          disambiguation: {
            candidates: [
              {
                canonicalPlayerId: 'player-1',
                displayName: 'John Smith'
              },
              {
                canonicalPlayerId: 'player-2',
                displayName: 'John Smith'
              }
            ],
            expiresAt: '2026-03-15T18:01:00.000Z'
          },
          kind: 'ambiguous',
          stateChanged: false,
          submissionId: 'submission-ambiguous',
          turnAdvanced: false
        }}
      />
    );

    expect(
      screen.getByText(/validation is blocked until the player identity is unambiguous/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText('John Smith')).toHaveLength(2);
  });

  it('renders ambiguity guidance without a candidate list when none are available', () => {
    render(
      <ValidationFeedback
        result={{
          disambiguation: {
            candidates: [],
            expiresAt: '2026-03-15T18:01:00.000Z'
          },
          kind: 'ambiguous',
          stateChanged: false,
          submissionId: 'submission-ambiguous-empty',
          turnAdvanced: false
        }}
      />
    );

    expect(
      screen.getByText(/no single canonical nhl player identity could be confirmed/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});
