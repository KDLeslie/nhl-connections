/* Purpose: Verify the guest entry flow integrates safe-retry and cooldown messaging in the rendered UI. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GuestEntryPage } from '../../src/pages/guest/GuestEntryPage/GuestEntryPage';

describe('guestEntryPage integration', () => {
  it('shows safe retry state and then returns to active gameplay after retry succeeds', async () => {
    const user = userEvent.setup();
    const startSession = vi.fn().mockResolvedValue({
      errorCode: 'GAME_START_FAILED_INITIAL',
      guestSessionId: 'guest-1',
      guestSessionStatus: 'retry_pending',
      kind: 'safe_retry',
      message: 'Retry from the guest entry point.',
      retryWindow: {
        allowedAttempts: 1,
        expiresInSeconds: 180,
        remainingAttempts: 1
      },
      safeRetryState: true
    });
    const retrySession = vi.fn().mockResolvedValue({
      gameSessionId: 'game-2',
      gameStatus: 'active',
      guestSessionId: 'guest-1',
      kind: 'success',
      modeAccess: ['casual', 'ranked', 'practice'],
      role: 'guest_user'
    });

    render(<GuestEntryPage retrySession={retrySession} startSession={startSession} />);

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-safe-retry-state')).toBeInTheDocument();
    });
    expect(screen.getByText(/retry window expires in 180 seconds/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry game start/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-active-state')).toBeInTheDocument();
    });
    expect(screen.getByText(/validation: server authoritative/i)).toBeInTheDocument();
  });

  it('shows cooldown and creation-failure messaging while staying at the guest entry point', async () => {
    const user = userEvent.setup();
    const startSession = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'GUEST_SESSION_THROTTLED',
        kind: 'throttled',
        message: 'Guest play is temporarily unavailable. Please retry when the cooldown ends.',
        retryAfterSeconds: 120
      })
      .mockResolvedValueOnce({
        errorCode: 'GUEST_SESSION_UNAVAILABLE',
        kind: 'creation_failure',
        message: 'Guest play is unavailable right now.',
        retryable: true
      });

    render(<GuestEntryPage startSession={startSession} />);

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByText(/cooldown active\. retry after 120 seconds/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByText('Guest play is unavailable right now.')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('guest-active-state')).not.toBeInTheDocument();
  });
});
