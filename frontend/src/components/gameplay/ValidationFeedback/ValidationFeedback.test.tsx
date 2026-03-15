/* Purpose: Cover shared idle and evidence-panel rendering branches for the UC-35 feedback component. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ValidationFeedback } from './ValidationFeedback';

describe('ValidationFeedback', () => {
  it('renders an idle prompt when no validation result exists yet', () => {
    render(<ValidationFeedback />);

    expect(
      screen.getByText(/submit a player name to receive authoritative validation feedback/i)
    ).toBeInTheDocument();
  });

  it('renders the embedded evidence panel when accepted evidence data is already loaded', () => {
    const onCloseEvidence = vi.fn();

    render(
      <ValidationFeedback
        evidencePanelState={{
          errorMessage: null,
          evidence: {
            acceptedPlayerId: '8477934',
            evidenceSource: 'derived_from_nhl_game_records',
            gameType: 'regular_season',
            kind: 'evidence_reference',
            recordedAt: '2026-03-15T18:00:00.000Z',
            seasonLabel: '2025-2026',
            submissionId: 'submission-accepted',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22',
            validationStatus: 'accepted'
          },
          isLoading: false,
          isOpen: true,
          submissionId: 'submission-accepted'
        }}
        onCloseEvidence={onCloseEvidence}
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

    expect(screen.getByRole('button', { name: /close/i })).toBeInTheDocument();
    expect(screen.getByText(/accepted nhl evidence/i)).toBeInTheDocument();
  });
});
