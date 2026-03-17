/* Purpose: Verify UC-36 connection metadata renders primary details, alternate-context states, and incomplete notices safely. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConnectionMetadata } from './ConnectionMetadata';

const completeMetadata = {
  acceptedPlayerId: '8477934',
  alternateContextCount: 2,
  historyRecorded: true,
  participantAudience: 'all_active_participants' as const,
  primaryMetadata: {
    completenessStatus: 'complete' as const,
    gameType: 'regular_season' as const,
    missingFields: [],
    seasonLabel: '2025-2026',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22'
  },
  submissionId: 'submission-1',
  turnId: 'turn-1'
};

describe('ConnectionMetadata', () => {
  it('renders primary metadata and triggers alternate-context loading on demand', async () => {
    const user = userEvent.setup();
    const onLoadAlternateContexts = vi.fn();

    render(
      <ConnectionMetadata
        metadata={completeMetadata}
        onLoadAlternateContexts={onLoadAlternateContexts}
      />
    );

    expect(screen.getByText(/^edmonton oilers$/i, { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText(/^2025-2026$/i, { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText(/^regular season$/i, { selector: 'dd' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /review 2 other valid contexts/i }));

    expect(onLoadAlternateContexts).toHaveBeenCalledTimes(1);
  });

  it('uses the singular alternate-context label when exactly one other context exists', () => {
    render(
      <ConnectionMetadata
        metadata={{
          ...completeMetadata,
          alternateContextCount: 1
        }}
        onLoadAlternateContexts={() => undefined}
      />
    );

    expect(screen.getByRole('button', { name: /review 1 other valid context$/i })).toBeInTheDocument();
  });

  it('renders loading, error, and empty alternate-context states', () => {
    const { rerender } = render(
      <ConnectionMetadata
        alternateContextsState={{
          contexts: null,
          errorMessage: null,
          isLoading: true,
          isOpen: true
        }}
        metadata={completeMetadata}
      />
    );

    expect(screen.getByTestId('connection-metadata-alternates-loading')).toBeInTheDocument();

    rerender(
      <ConnectionMetadata
        alternateContextsState={{
          contexts: null,
          errorMessage: 'Forbidden.',
          isLoading: false,
          isOpen: true
        }}
        metadata={completeMetadata}
      />
    );

    expect(screen.getByTestId('connection-metadata-alternates-error')).toHaveTextContent(
      /forbidden/i
    );

    rerender(
      <ConnectionMetadata
        alternateContextsState={{
          contexts: [],
          errorMessage: null,
          isLoading: false,
          isOpen: true
        }}
        metadata={{
          ...completeMetadata,
          alternateContextCount: 0
        }}
      />
    );

    expect(screen.getByTestId('connection-metadata-alternates-empty')).toBeInTheDocument();
  });

  it('renders alternate contexts and incomplete-metadata notices without fabricating values', () => {
    render(
      <ConnectionMetadata
        alternateContextsState={{
          contexts: [
            {
              gameType: 'playoff',
              seasonLabel: '2024-2025',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            }
          ],
          errorMessage: null,
          isLoading: false,
          isOpen: true
        }}
        metadata={{
          ...completeMetadata,
          primaryMetadata: {
            completenessStatus: 'incomplete',
            gameType: null,
            missingFields: ['season', 'game_type'],
            seasonLabel: null,
            teamDisplayName: null,
            teamId: '22'
          },
          transparencyNotice:
            'Connection accepted. Metadata is incomplete because season and game type are unavailable.'
        }}
      />
    );

    expect(screen.getByText(/^22$/u)).toBeInTheDocument();
    expect(screen.getAllByText(/unavailable/i).length).toBeGreaterThan(1);
    expect(screen.getByTestId('connection-metadata-transparency')).toBeInTheDocument();
    expect(screen.getByTestId('connection-metadata-missing-fields')).toHaveTextContent(
      /season, game type/i
    );
    expect(screen.getByTestId('connection-metadata-alternates-list')).toHaveTextContent(
      /2024-2025/i
    );
  });
});
