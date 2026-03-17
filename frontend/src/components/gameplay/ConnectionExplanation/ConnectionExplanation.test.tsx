/* Purpose: Verify UC-39 connection explanation rendering for accepted, rejected, supporting-record, and warning states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConnectionExplanation } from './ConnectionExplanation';

const completeExplanation = {
  acceptedPlayerId: '8477934',
  additionalSupportingRecordCount: 2,
  historyRecorded: true,
  nextTurnReady: true,
  participantAudience: 'all_active_participants' as const,
  primaryExplanation: {
    completenessStatus: 'complete' as const,
    explanationText:
      'Connection accepted: both players were teammates on Edmonton Oilers during the 2025-2026 regular season.',
    gameType: 'regular_season' as const,
    missingFields: [],
    seasonLabel: '2025-2026',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22'
  },
  submissionId: 'submission-1',
  turnId: 'turn-1'
};

describe('ConnectionExplanation', () => {
  it('renders primary explanation details and triggers supporting-record loading on demand', async () => {
    const user = userEvent.setup();
    const onLoadSupportingRecords = vi.fn();

    render(
      <ConnectionExplanation
        explanation={completeExplanation}
        onLoadSupportingRecords={onLoadSupportingRecords}
      />
    );

    expect(screen.getByTestId('connection-explanation-text')).toHaveTextContent(/edmonton oilers/i);
    expect(screen.getByText(/^2025-2026$/i, { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText(/^regular season$/i, { selector: 'dd' })).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /review 2 additional supporting records/i })
    );

    expect(onLoadSupportingRecords).toHaveBeenCalledTimes(1);
  });

  it('uses the singular supporting-record label when exactly one additional record exists', () => {
    render(
      <ConnectionExplanation
        explanation={{
          ...completeExplanation,
          additionalSupportingRecordCount: 1
        }}
        onLoadSupportingRecords={() => undefined}
      />
    );

    expect(
      screen.getByRole('button', { name: /review 1 additional supporting record$/i })
    ).toBeInTheDocument();
  });

  it('renders loading, error, and empty supporting-record states', () => {
    const { rerender } = render(
      <ConnectionExplanation
        explanation={completeExplanation}
        supportingRecordsState={{
          errorMessage: null,
          isLoading: true,
          isOpen: true,
          supportingRecords: null
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-supporting-loading')).toBeInTheDocument();

    rerender(
      <ConnectionExplanation
        explanation={completeExplanation}
        supportingRecordsState={{
          errorMessage: 'Forbidden.',
          isLoading: false,
          isOpen: true,
          supportingRecords: null
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-supporting-error')).toHaveTextContent(
      /forbidden/i
    );

    rerender(
      <ConnectionExplanation
        explanation={{
          ...completeExplanation,
          additionalSupportingRecordCount: 0
        }}
        supportingRecordsState={{
          errorMessage: null,
          isLoading: false,
          isOpen: true,
          supportingRecords: []
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-supporting-empty')).toBeInTheDocument();
  });

  it('renders supporting records and warning details without fabricating missing fields', () => {
    render(
      <ConnectionExplanation
        explanation={{
          ...completeExplanation,
          primaryExplanation: {
            completenessStatus: 'incomplete',
            explanationText: null,
            gameType: null,
            missingFields: ['season', 'game_type', 'explanation_text'],
            seasonLabel: null,
            teamDisplayName: null,
            teamId: '22'
          },
          transparencyWarning:
            'Connection accepted. Explanation is incomplete because season, game type, detailed explanation text are unavailable.'
        }}
        supportingRecordsState={{
          errorMessage: null,
          isLoading: false,
          isOpen: true,
          supportingRecords: [
            {
              explanationText:
                'Connection accepted: both players were teammates on Toronto Maple Leafs during the 2023-2024 regular season.',
              gameType: 'regular_season',
              seasonLabel: '2023-2024',
              teamDisplayName: 'Toronto Maple Leafs',
              teamId: '10'
            }
          ]
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-text-unavailable')).toBeInTheDocument();
    expect(screen.getByTestId('connection-explanation-warning')).toHaveTextContent(/incomplete/i);
    expect(screen.getByTestId('connection-explanation-missing-fields')).toHaveTextContent(
      /season, game type, explanation_text/i
    );
    expect(screen.getByTestId('connection-explanation-supporting-list')).toHaveTextContent(
      /toronto maple leafs/i
    );
  });

  it('renders supporting record fallback text when explanation text is missing', () => {
    render(
      <ConnectionExplanation
        explanation={completeExplanation}
        supportingRecordsState={{
          errorMessage: null,
          isLoading: false,
          isOpen: true,
          supportingRecords: [
            {
              explanationText: null,
              gameType: null,
              seasonLabel: null,
              teamDisplayName: null,
              teamId: '22'
            }
          ]
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-supporting-list')).toHaveTextContent(
      /22 \| unavailable \| unavailable/i
    );
  });

  it('formats supporting record fallback text with explicit season and game type values', () => {
    render(
      <ConnectionExplanation
        explanation={completeExplanation}
        supportingRecordsState={{
          errorMessage: null,
          isLoading: false,
          isOpen: true,
          supportingRecords: [
            {
              explanationText: null,
              gameType: 'regular_season',
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            }
          ]
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-supporting-list')).toHaveTextContent(
      /edmonton oilers \| 2025-2026 \| regular season/i
    );
  });

  it('handles undefined supporting record fields in fallback rendering', () => {
    render(
      <ConnectionExplanation
        explanation={completeExplanation}
        supportingRecordsState={{
          errorMessage: null,
          isLoading: false,
          isOpen: true,
          supportingRecords: [
            {
              explanationText: undefined,
              gameType: undefined,
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            } as never
          ]
        }}
      />
    );

    expect(screen.getByTestId('connection-explanation-supporting-list')).toHaveTextContent(
      /edmonton oilers \| 2025-2026 \| unavailable/i
    );
  });

  it('renders rejected and idle states when no accepted explanation is available', () => {
    const { rerender } = render(
      <ConnectionExplanation invalidFeedbackMessage="No qualifying NHL overlap was found." />
    );

    expect(screen.getByTestId('connection-explanation-rejected')).toHaveTextContent(
      /no qualifying nhl overlap/i
    );

    rerender(<ConnectionExplanation />);

    expect(screen.getByTestId('connection-explanation-idle')).toBeInTheDocument();
  });
});
