/* Purpose: Verify chain validation detail rendering for available, unavailable, and unselected states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChainValidationDetail } from './ChainValidationDetail';

describe('ChainValidationDetail', () => {
  it('renders nothing when no entry is selected', () => {
    const { container } = render(<ChainValidationDetail entry={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows unavailable details fallback text when entry has no detail payload', () => {
    render(
      <ChainValidationDetail
        entry={{
          displayName: 'Connor McDavid',
          entryId: 'chain-entry-0',
          explanationDetail: null,
          orderIndex: 0,
          playerId: '8478402',
          submittedAt: '2026-03-20T18:00:00.000Z',
          submittedByParticipantId: null,
          validationDetail: null,
          validationDetailId: null
        }}
      />
    );

    expect(screen.getByText(/details unavailable/i)).toBeInTheDocument();
  });

  it('renders all validation fields and fallback values when present', () => {
    const { rerender } = render(
      <ChainValidationDetail
        entry={{
          displayName: 'Leon Draisaitl',
          entryId: 'chain-entry-1',
          explanationDetail: null,
          orderIndex: 1,
          playerId: '8477934',
          submittedAt: '2026-03-20T18:01:00.000Z',
          submittedByParticipantId: 'participant-1',
          validationDetail: {
            gameType: 'regular_season',
            seasonRange: '2025-2026',
            source: 'connection_metadata',
            teamName: 'Edmonton Oilers'
          },
          validationDetailId: 'detail-1'
        }}
      />
    );

    expect(screen.getByText(/Validation Detail/i)).toBeInTheDocument();
    expect(screen.getByText('Edmonton Oilers')).toBeInTheDocument();
    expect(screen.getByText('2025-2026')).toBeInTheDocument();
    expect(screen.getByText('regular_season')).toBeInTheDocument();
    expect(screen.getByText('connection_metadata')).toBeInTheDocument();

    rerender(
      <ChainValidationDetail
        entry={{
          displayName: 'Zach Hyman',
          entryId: 'chain-entry-2',
          explanationDetail: null,
          orderIndex: 2,
          playerId: '8475786',
          submittedAt: '2026-03-20T18:02:00.000Z',
          submittedByParticipantId: 'participant-2',
          validationDetail: {
            gameType: null,
            seasonRange: null,
            source: null,
            teamName: null
          },
          validationDetailId: 'detail-2'
        }}
      />
    );

    expect(screen.getAllByText(/Unknown/)).toHaveLength(4);
  });
});
