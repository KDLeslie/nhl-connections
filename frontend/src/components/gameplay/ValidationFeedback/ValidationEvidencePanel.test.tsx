/* Purpose: Cover open, loading, error, and hidden states for the UC-35 evidence-review panel. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ValidationEvidencePanel } from './ValidationEvidencePanel';

describe('ValidationEvidencePanel', () => {
  it('renders loading, error, and ready evidence states while hiding the panel when closed', () => {
    const { rerender } = render(<ValidationEvidencePanel isOpen={false} />);

    expect(screen.queryByLabelText(/validation evidence/i)).not.toBeInTheDocument();

    rerender(<ValidationEvidencePanel isLoading isOpen />);
    expect(screen.getByText(/loading evidence reference/i)).toBeInTheDocument();

    rerender(<ValidationEvidencePanel errorMessage="Forbidden." isOpen />);
    expect(screen.getByRole('alert')).toHaveTextContent('Forbidden.');

    rerender(
      <ValidationEvidencePanel
        evidence={{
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
        }}
        isOpen
      />
    );

    expect(screen.getByText('Edmonton Oilers')).toBeInTheDocument();
    expect(screen.getByText('2025-2026')).toBeInTheDocument();
  });

  it('falls back to the team id label and calls onClose when the panel closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ValidationEvidencePanel
        evidence={{
          acceptedPlayerId: '8477934',
          evidenceSource: 'derived_from_nhl_game_records',
          gameType: 'regular_season',
          kind: 'evidence_reference',
          recordedAt: '2026-03-15T18:00:00.000Z',
          seasonLabel: '2025-2026',
          submissionId: 'submission-accepted',
          teamDisplayName: null,
          teamId: '22',
          validationStatus: 'accepted'
        }}
        isOpen
        onClose={onClose}
      />
    );

    expect(screen.getByText('22')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
