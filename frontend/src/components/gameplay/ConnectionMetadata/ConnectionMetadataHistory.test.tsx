/* Purpose: Verify UC-36 historical metadata snapshots render idle and replay states correctly. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConnectionMetadataHistory } from './ConnectionMetadataHistory';

describe('ConnectionMetadataHistory', () => {
  it('renders an idle prompt when no history selection exists', () => {
    render(<ConnectionMetadataHistory />);

    expect(screen.getByTestId('connection-metadata-history-idle')).toBeInTheDocument();
  });

  it('renders the stored snapshot and transparency notice when history metadata exists', () => {
    render(
      <ConnectionMetadataHistory
        history={{
          acceptedPlayerId: '8477934',
          alternateContextCount: 1,
          kind: 'history',
          matchesLiveAcceptedSnapshot: true,
          primaryMetadata: {
            completenessStatus: 'incomplete',
            gameType: null,
            missingFields: ['season'],
            seasonLabel: null,
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          },
          submissionId: 'submission-1',
          transparencyNotice:
            'Connection accepted. Metadata is incomplete because season is unavailable.'
        }}
      />
    );

    expect(screen.getByTestId('connection-metadata-history')).toHaveTextContent(/edmonton oilers/i);
    expect(screen.getByText(/additional valid contexts: 1/i)).toBeInTheDocument();
    expect(screen.getByText(/season is unavailable/i)).toBeInTheDocument();
    expect(screen.getByTestId('connection-metadata-history-match')).toBeInTheDocument();
  });

  it('omits the match-confirmation line when the stored snapshot is not marked as a live replay match', () => {
    render(
      <ConnectionMetadataHistory
        history={{
          acceptedPlayerId: '8477934',
          alternateContextCount: 0,
          kind: 'history',
          matchesLiveAcceptedSnapshot: false,
          primaryMetadata: {
            completenessStatus: 'complete',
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

    expect(screen.queryByTestId('connection-metadata-history-match')).not.toBeInTheDocument();
  });
});
