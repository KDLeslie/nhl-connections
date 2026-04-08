/* Purpose: Verify the guest entry page handles success, exit, and retry terminal states at the component level. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GuestEntryPage } from './GuestEntryPage';

describe('GuestEntryPage', () => {
  it('starts a guest session successfully and ends it from the active state', async () => {
    const user = userEvent.setup();
    const onSessionActivated = vi.fn();
    const onSessionCleared = vi.fn();
    const startSession = vi.fn().mockResolvedValue({
      gameSessionId: 'game-1',
      gameStatus: 'active',
      guestSessionId: 'guest-1',
      kind: 'success',
      modeAccess: ['casual', 'ranked'],
      role: 'guest_user'
    });
    const endSession = vi.fn().mockResolvedValue({
      kind: 'ended'
    });

    render(
      <GuestEntryPage
        endSession={endSession}
        initialMode="casual"
        onSessionActivated={onSessionActivated}
        onSessionCleared={onSessionCleared}
        startSession={startSession}
      />
    );

    await user.click(screen.getByRole('button', { name: /play as guest/i }));

    await waitFor(() => {
      expect(screen.getByTestId('guest-active-state')).toBeInTheDocument();
    });
    expect(startSession).toHaveBeenCalledWith({
      mode: 'casual'
    });

    await user.click(screen.getByRole('button', { name: /exit guest session/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/guest session ended\. start a new guest session whenever you are ready\./i)
      ).toBeInTheDocument();
    });
    expect(endSession).toHaveBeenCalledWith('guest-1');
    expect(onSessionActivated).toHaveBeenCalledWith({
      guestSessionId: 'guest-1',
      playerType: 'guest_user'
    });
    expect(onSessionCleared).toHaveBeenCalledTimes(1);
  });

  it('handles retry failure and termination states gracefully', async () => {
    const user = userEvent.setup();
    const onGameStartFailed = vi.fn();
    const startSession = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'GAME_START_FAILED_INITIAL',
        guestSessionId: 'guest-safe-retry',
        guestSessionStatus: 'retry_pending',
        kind: 'safe_retry',
        message: 'Retry from the guest entry point.',
        retryWindow: {
          allowedAttempts: 1,
          expiresInSeconds: 180,
          remainingAttempts: 1
        },
        safeRetryState: true
      })
      .mockResolvedValueOnce({
        errorCode: 'GAME_START_FAILED_INITIAL',
        guestSessionId: 'guest-safe-retry-2',
        guestSessionStatus: 'retry_pending',
        kind: 'safe_retry',
        message: 'Retry from the guest entry point.',
        retryWindow: {
          allowedAttempts: 1,
          expiresInSeconds: 180,
          remainingAttempts: 1
        },
        safeRetryState: true
      })
      .mockResolvedValueOnce({
        errorCode: 'GAME_START_FAILED_INITIAL',
        guestSessionId: 'guest-safe-retry-3',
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
    const retrySession = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'GAME_START_FAILED',
        kind: 'retry_failure',
        message: 'Retry failed.',
        retryable: false
      })
      .mockResolvedValueOnce({
        errorCode: 'GUEST_SESSION_TERMINATED',
        kind: 'terminated',
        message: 'Start a new guest session.',
        requiresNewGuestStart: true
      })
      .mockRejectedValueOnce(new Error('unexpected'));

    render(
      <GuestEntryPage
        onGameStartFailed={onGameStartFailed}
        retrySession={retrySession}
        startSession={startSession}
      />
    );

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-safe-retry-state')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry game start/i }));
    await waitFor(() => {
      expect(screen.getByText('Retry failed.')).toBeInTheDocument();
    });
    expect(onGameStartFailed).toHaveBeenCalledWith('Retry failed.');

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-safe-retry-state')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry game start/i }));
    await waitFor(() => {
      expect(screen.getByText('Start a new guest session.')).toBeInTheDocument();
    });
    expect(onGameStartFailed).toHaveBeenCalledWith('Start a new guest session.');

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-safe-retry-state')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry game start/i }));
    await waitFor(() => {
      expect(
        screen.getByText('The guest retry could not be completed. Start a new guest session.')
      ).toBeInTheDocument();
    });
    expect(onGameStartFailed).toHaveBeenCalledWith(
      'The guest retry could not be completed. Start a new guest session.'
    );
  });

  it('activates the guest session after a successful retry', async () => {
    const user = userEvent.setup();
    const onSessionActivated = vi.fn();
    const startSession = vi.fn().mockResolvedValue({
      errorCode: 'GAME_START_FAILED_INITIAL',
      guestSessionId: 'guest-safe-retry-success',
      guestSessionStatus: 'retry_pending',
      kind: 'safe_retry',
      message: 'Retry from the guest entry point.',
      retryWindow: {
        allowedAttempts: 2,
        expiresInSeconds: 180,
        remainingAttempts: 1
      },
      safeRetryState: true
    });
    const retrySession = vi.fn().mockResolvedValue({
      gameSessionId: 'game-retried',
      gameStatus: 'active',
      guestSessionId: 'guest-safe-retry-success',
      kind: 'success',
      modeAccess: ['ranked'],
      role: 'guest_user'
    });

    render(
      <GuestEntryPage
        onSessionActivated={onSessionActivated}
        retrySession={retrySession}
        startSession={startSession}
      />
    );

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-safe-retry-state')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry game start/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-active-state')).toBeInTheDocument();
    });
    expect(onSessionActivated).toHaveBeenCalledWith({
      guestSessionId: 'guest-safe-retry-success',
      playerType: 'guest_user'
    });
  });

  it('handles generic start and end errors gracefully', async () => {
    const user = userEvent.setup();
    render(
      <GuestEntryPage
        endSession={vi.fn().mockRejectedValue(new Error('end failure'))}
        retrySession={vi.fn().mockRejectedValue(new Error('unexpected'))}
        startSession={vi.fn()
          .mockRejectedValueOnce(new Error('network'))
          .mockResolvedValueOnce({
            errorCode: 'GAME_START_FAILED_INITIAL',
            guestSessionId: 'guest-end-safe-retry',
            guestSessionStatus: 'retry_pending',
            kind: 'safe_retry',
            message: 'Retry from the guest entry point.',
            retryWindow: {
              allowedAttempts: 1,
              expiresInSeconds: 180,
              remainingAttempts: 1
            },
            safeRetryState: true
          })}
      />
    );

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(
        screen.getByText('Guest play is temporarily unavailable. Please try again.')
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await waitFor(() => {
      expect(screen.getByTestId('guest-safe-retry-state')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /end guest session/i }));
    await waitFor(() => {
      expect(screen.getByText(/could not be ended cleanly/i)).toBeInTheDocument();
    });
  });
});
