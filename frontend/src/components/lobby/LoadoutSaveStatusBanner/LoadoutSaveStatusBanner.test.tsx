/* Purpose: Verify UC-12 loadout-save status banner messaging for confirmed, warning, retry, lock, and helper states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSaveResultMock } from '../../../../tests/prematchPowerupLoadoutMocks';
import { LoadoutSaveStatusBanner } from './LoadoutSaveStatusBanner';

describe('LoadoutSaveStatusBanner', () => {
  it('renders confirmed save feedback as a polite status update', () => {
    render(<LoadoutSaveStatusBanner saveResult={createSaveResultMock()} />);

    const banner = screen.getByTestId('loadout-save-status-success');
    expect(banner).toHaveAttribute('aria-live', 'polite');
    expect(banner).toHaveTextContent(/confirmed and saved/i);
  });

  it('renders warning and retry states as assertive alerts', () => {
    const { rerender } = render(
      <LoadoutSaveStatusBanner
        saveResult={{
          candidateLoadoutApplied: false,
          currentConfirmedLoadout: null,
          invalidPowerupIds: ['powerup-time-warp'],
          kind: 'rejected_invalid_loadout',
          reasonCode: 'contains_mode_ineligible',
          saveStatus: 'rejected_invalid_loadout',
          selectionLimit: 2,
          warningMessage: 'Time Warp is unavailable in this mode.'
        }}
      />
    );
    expect(screen.getByTestId('loadout-save-status-warning')).toHaveAttribute('aria-live', 'assertive');

    rerender(
      <LoadoutSaveStatusBanner
        saveResult={{
          automaticRetryCount: 1,
          candidateLoadoutApplied: false,
          currentConfirmedLoadout: null,
          currentConfirmedLoadoutRetained: false,
          kind: 'manual_retry_required',
          manualRetryAcceptsEditedSelection: true,
          nextStep: 'retry_manually',
          playerMessage: 'Save is still pending. Retry manually.',
          saveStatus: 'manual_retry_required'
        }}
      />
    );
    expect(screen.getByTestId('loadout-save-status-retry')).toHaveAttribute('aria-live', 'assertive');
  });

  it('renders locked and selection-data-unavailable outcomes with their player-facing message', () => {
    const { rerender } = render(
      <LoadoutSaveStatusBanner
        saveResult={{
          candidateLoadoutApplied: false,
          currentConfirmedLoadout: null,
          kind: 'setup_window_locked',
          matchStartLoadoutStatus: 'no_loadout',
          nextStep: 'proceed_to_match_state',
          playerMessage: 'Setup window is locked.',
          saveStatus: 'setup_window_locked'
        }}
      />
    );
    expect(screen.getByTestId('loadout-save-status-locked')).toHaveTextContent(/setup window is locked/i);

    rerender(
      <LoadoutSaveStatusBanner
        saveResult={{
          candidateLoadoutApplied: false,
          currentConfirmedLoadout: null,
          kind: 'selection_data_unavailable',
          playerMessage: 'Selection data is temporarily unavailable.',
          saveStatus: 'selection_data_unavailable'
        }}
      />
    );
    expect(screen.getByTestId('loadout-save-status-warning')).toHaveTextContent(/temporarily unavailable/i);
  });

  it('renders helper messaging when no save result exists and hides itself when nothing should be shown', () => {
    const { rerender } = render(
      <LoadoutSaveStatusBanner helperMessage="Confirm empty loadout again to continue." />
    );
    expect(screen.getByTestId('loadout-save-status-helper')).toHaveTextContent(/confirm empty loadout/i);

    rerender(<LoadoutSaveStatusBanner saveResult={null} />);
    expect(screen.queryByTestId(/loadout-save-status-/)).not.toBeInTheDocument();
  });

  it('maps access-denied outcomes to warning tone and alert live region', () => {
    render(
      <LoadoutSaveStatusBanner
        saveResult={{
          errorCode: 'PREMATCH_POWERUP_ACCESS_DENIED',
          kind: 'access_denied',
          message: 'Access denied.'
        }}
      />
    );

    expect(screen.getByTestId('loadout-save-status-warning')).toHaveTextContent(/access denied/i);
    expect(screen.getByTestId('loadout-save-status-warning')).toHaveAttribute('aria-live', 'assertive');
  });
});
