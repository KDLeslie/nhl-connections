/* Purpose: Verify the accepted UC-35 validation feedback state and evidence-review affordance. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ValidationFeedback } from './ValidationFeedback';

describe('ValidationFeedback accepted state', () => {
  it('renders accepted evidence details and opens the evidence review flow on demand', async () => {
    const user = userEvent.setup();
    const onOpenEvidence = vi.fn();

    render(
      <ValidationFeedback
        onOpenEvidence={onOpenEvidence}
        result={{
          canonicalPlayerId: '8477934',
          evidenceSummary: {
            evidenceSource: 'derived_from_nhl_game_records',
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          },
          kind: 'accepted',
          stateChanged: true,
          submissionId: 'submission-accepted',
          turnAdvanced: true
        }}
      />
    );

    expect(screen.getByText(/real nhl evidence confirmed this connection/i)).toBeInTheDocument();
    expect(screen.getByText(/^edmonton oilers$/i, { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText(/^2025-2026$/i, { selector: 'dd' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /review evidence/i }));

    expect(onOpenEvidence).toHaveBeenCalledWith('submission-accepted');
  });

  it('falls back to the team id when no team display name is available', () => {
    render(
      <ValidationFeedback
        result={{
          canonicalPlayerId: '8477934',
          evidenceSummary: {
            evidenceSource: 'derived_from_nhl_game_records',
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamId: '22'
          },
          kind: 'accepted',
          stateChanged: true,
          submissionId: 'submission-accepted-fallback',
          turnAdvanced: true
        }}
      />
    );

    expect(screen.getByText(/^22$/u)).toBeInTheDocument();
    expect(screen.getByText(/^regular season$/i, { selector: 'dd' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /review evidence/i })).not.toBeInTheDocument();
  });
});
