/* Purpose: Verify timeout timer display renders availability, countdown, expiry, and resync feedback branches. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TimeoutTimerDisplay } from './TimeoutTimerDisplay';

describe('TimeoutTimerDisplay', () => {
  it('renders unavailable state when no authoritative expiry is present', () => {
    render(
      <TimeoutTimerDisplay
        expiresAt={null}
        remainingMs={0}
        resyncState="idle"
      />
    );

    expect(screen.getByTestId('timeout-timer-unavailable')).toBeInTheDocument();
  });

  it('renders active countdown and omits expiry/resync warnings while idle', () => {
    render(
      <TimeoutTimerDisplay
        expiresAt="2026-03-24T00:00:10.000Z"
        remainingMs={3201}
        resyncState="idle"
      />
    );

    expect(screen.getByTestId('timeout-timer-remaining')).toHaveTextContent('4s remaining');
    expect(screen.queryByTestId('timeout-timer-expired')).not.toBeInTheDocument();
    expect(screen.queryByTestId('timeout-timer-resyncing')).not.toBeInTheDocument();
    expect(screen.queryByTestId('timeout-timer-resync-failed')).not.toBeInTheDocument();
  });

  it('renders resyncing copy with both fallback and custom status text', () => {
    const { rerender } = render(
      <TimeoutTimerDisplay
        expiresAt="2026-03-24T00:00:10.000Z"
        remainingMs={1500}
        resyncState="resyncing"
      />
    );

    expect(screen.getByTestId('timeout-timer-resyncing')).toHaveTextContent(
      'Resyncing timer with the server...'
    );

    rerender(
      <TimeoutTimerDisplay
        expiresAt="2026-03-24T00:00:10.000Z"
        remainingMs={1500}
        resyncState="resyncing"
        statusMessage="Resyncing timer from authoritative state."
      />
    );

    expect(screen.getByTestId('timeout-timer-resyncing')).toHaveTextContent(
      'Resyncing timer from authoritative state.'
    );
  });

  it('renders failed resync copy and expired state for non-positive remaining time', () => {
    const { rerender } = render(
      <TimeoutTimerDisplay
        expiresAt="2026-03-24T00:00:10.000Z"
        remainingMs={-20}
        resyncState="failed"
      />
    );

    expect(screen.getByTestId('timeout-timer-remaining')).toHaveTextContent('0s remaining');
    expect(screen.getByTestId('timeout-timer-expired')).toBeInTheDocument();
    expect(screen.getByTestId('timeout-timer-resync-failed')).toHaveTextContent(
      'Unable to resync timer right now.'
    );

    rerender(
      <TimeoutTimerDisplay
        expiresAt="2026-03-24T00:00:10.000Z"
        remainingMs={0}
        resyncState="failed"
        statusMessage="Could not resync timer state."
      />
    );

    expect(screen.getByTestId('timeout-timer-resync-failed')).toHaveTextContent(
      'Could not resync timer state.'
    );
  });
});
