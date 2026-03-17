/* Purpose: Verify UC-39 historical explanation snapshots render idle, warning, and replay-match states correctly. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConnectionExplanationHistory } from './ConnectionExplanationHistory';

describe('ConnectionExplanationHistory', () => {
  it('renders an idle prompt when no history selection exists', () => {
    render(<ConnectionExplanationHistory />);

    expect(screen.getByTestId('connection-explanation-history-idle')).toBeInTheDocument();
  });

  it('renders stored explanation details and warning context when history exists', () => {
    render(
      <ConnectionExplanationHistory
        history={{
          acceptedPlayerId: '8477934',
          additionalSupportingRecordCount: 1,
          kind: 'history',
          matchesLiveAcceptedSnapshot: true,
          primaryExplanation: {
            completenessStatus: 'incomplete',
            explanationText: null,
            gameType: null,
            missingFields: ['season', 'game_type', 'explanation_text'],
            seasonLabel: null,
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          },
          submissionId: 'submission-1',
          transparencyWarning:
            'Connection accepted. Explanation is incomplete because season, game type, detailed explanation text are unavailable.'
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-history')).toHaveTextContent(/edmonton oilers/i);
    expect(screen.getByText(/detailed explanation text was unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/additional supporting records: 1/i)).toBeInTheDocument();
    expect(screen.getByText(/season, game type/i)).toBeInTheDocument();
    expect(screen.getByTestId('connection-explanation-history-match')).toBeInTheDocument();
  });

  it('omits the match-confirmation line when replay is not marked as matching the live snapshot', () => {
    render(
      <ConnectionExplanationHistory
        history={{
          acceptedPlayerId: '8477934',
          additionalSupportingRecordCount: 0,
          kind: 'history',
          matchesLiveAcceptedSnapshot: false,
          primaryExplanation: {
            completenessStatus: 'complete',
            explanationText:
              'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
            gameType: 'regular_season',
            missingFields: [],
            seasonLabel: '2025-2026',
            teamDisplayName: null,
            teamId: '22'
          },
          submissionId: 'submission-2'
        }}
      />
    );

    expect(screen.queryByTestId('connection-explanation-history-match')).not.toBeInTheDocument();
  });
});
