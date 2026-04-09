/* Purpose: Verify the secure login page handles success, MFA, profile retry, and logout branches. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  it('shows the success state, concurrent-session notice, and logout flow', async () => {
    const user = userEvent.setup();
    const onSessionActivated = vi.fn();
    const onSessionCleared = vi.fn();
    const login = vi.fn().mockResolvedValue({
      accountId: 'account-1',
      displacedSessionAt: '2026-03-14T12:00:00.000Z',
      kind: 'success',
      previousSessionTerminated: true,
      reasonCode: 'concurrent_session_replaced',
      recommendedNextAction: null,
      rememberMeToken: 'remember-me-token-1',
      role: 'registered_user',
      sessionId: 'session-1',
      sessionStatus: 'active',
      supportReference: null,
      username: 'registered_user_one'
    });
    const logout = vi.fn().mockResolvedValue(undefined);

    render(
      <LoginPage
        login={login}
        logout={logout}
        onSessionActivated={onSessionActivated}
        onSessionCleared={onSessionCleared}
      />
    );

    await user.type(screen.getByLabelText(/^email$/i), 'player@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText('Session Active')).toBeInTheDocument();
    });
    expect(screen.getByText(/previous session replaced/i)).toBeInTheDocument();
    expect(screen.getByText(/re authenticate displaced device/i)).toBeInTheDocument();
    expect(screen.getByText(/AUTH-SESSION-REPLACED/i)).toBeInTheDocument();
    expect(screen.getByText('Signed in as: registered_user_one')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /log out/i }));
    await waitFor(() => {
      expect(screen.getByText('You have been logged out.')).toBeInTheDocument();
    });
    expect(logout).toHaveBeenCalledWith('session-1');
    expect(onSessionActivated).toHaveBeenCalledWith({
      accountId: 'account-1',
      playerType: 'registered_user',
      rememberMeToken: 'remember-me-token-1',
      sessionId: 'session-1',
      username: 'registered_user_one'
    });
    expect(onSessionCleared).toHaveBeenCalledTimes(1);
  });

  it('handles MFA retry, expiry, and profile retry branches', async () => {
    const user = userEvent.setup();
    const onStatusNotice = vi.fn();
    const login = vi
      .fn()
      .mockResolvedValueOnce({
        kind: 'mfa_required',
        mfaChallengeId: 'challenge-1',
        mfaMethod: 'one_time_code',
        mfaRequired: true
      })
      .mockResolvedValueOnce({
        kind: 'mfa_required',
        mfaChallengeId: 'challenge-2',
        mfaMethod: 'one_time_code',
        mfaRequired: true
      });
    const verifyMfa = vi
      .fn()
      .mockResolvedValueOnce({
        challengeStatus: 'pending',
        errorCode: 'MFA_INVALID_CODE',
        kind: 'mfa_invalid',
        message: 'The one-time code is invalid.',
        retryable: true
      })
      .mockResolvedValueOnce({
        errorCode: 'MFA_CHALLENGE_EXPIRED',
        kind: 'mfa_expired',
        message: 'Restart login.'
      })
      .mockResolvedValueOnce({
        errorCode: 'PROFILE_UNAVAILABLE',
        kind: 'profile_unavailable',
        message: 'Profile data is incomplete.'
      });

    render(<LoginPage login={login} onStatusNotice={onStatusNotice} verifyMfa={verifyMfa} />);

    await user.type(screen.getByLabelText(/^email$/i), 'player@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /verify code/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/authenticator code/i), '111111');
    await user.click(screen.getByRole('button', { name: /verify code/i }));
    await waitFor(() => {
      expect(screen.getByText('The one-time code is invalid.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /verify code/i }));
    await waitFor(() => {
      expect(screen.getByText('Restart login.')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/^email$/i), 'player@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /verify code/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/authenticator code/i), '222222');
    await user.click(screen.getByRole('button', { name: /verify code/i }));
    await waitFor(() => {
      expect(screen.getByText(/profile access delayed/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/missing groups: none/i)).toBeInTheDocument();
    expect(onStatusNotice).toHaveBeenCalledWith('Profile data is incomplete.');
  });

  it('transitions from MFA verification into the success state', async () => {
    const user = userEvent.setup();
    const onSessionActivated = vi.fn();
    const login = vi.fn().mockResolvedValue({
      kind: 'mfa_required',
      mfaChallengeId: 'challenge-success',
      mfaMethod: 'one_time_code',
      mfaRequired: true
    });
    const verifyMfa = vi.fn().mockResolvedValue({
      accountId: 'account-2',
      displacedSessionAt: null,
      kind: 'success',
      previousSessionTerminated: false,
      reasonCode: null,
      recommendedNextAction: null,
      role: 'registered_user',
      sessionId: 'session-2',
      sessionStatus: 'active',
      supportReference: null,
      username: 'registered_user_two'
    });

    render(<LoginPage login={login} onSessionActivated={onSessionActivated} verifyMfa={verifyMfa} />);

    await user.type(screen.getByLabelText(/^email$/i), 'player@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /verify code/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/authenticator code/i), '246810');
    await user.click(screen.getByRole('button', { name: /verify code/i }));
    await waitFor(() => {
      expect(screen.getByText('Session Active')).toBeInTheDocument();
    });
    expect(onSessionActivated).toHaveBeenCalledWith({
      accountId: 'account-2',
      playerType: 'registered_user',
      sessionId: 'session-2',
      username: 'registered_user_two'
    });
  });

  it('accepts a refreshed MFA challenge returned from MFA verification', async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockResolvedValue({
      kind: 'mfa_required',
      mfaChallengeId: 'challenge-original',
      mfaMethod: 'one_time_code',
      mfaRequired: true
    });
    const verifyMfa = vi
      .fn()
      .mockResolvedValueOnce({
        challengeStatus: 'pending',
        errorCode: 'MFA_INVALID_CODE',
        kind: 'mfa_invalid',
        message: 'The one-time code is invalid.',
        retryable: true
      })
      .mockResolvedValueOnce({
        kind: 'mfa_required',
        mfaChallengeId: 'challenge-refresh',
        mfaMethod: 'one_time_code',
        mfaRequired: true
      });

    render(<LoginPage login={login} verifyMfa={verifyMfa} />);

    await user.type(screen.getByLabelText(/^email$/i), 'player@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /verify code/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/authenticator code/i), '111111');
    await user.click(screen.getByRole('button', { name: /verify code/i }));
    await waitFor(() => {
      expect(screen.getByText('The one-time code is invalid.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /verify code/i }));
    await waitFor(() => {
      expect(screen.queryByText('The one-time code is invalid.')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /verify code/i })).toBeInTheDocument();
    expect(verifyMfa).toHaveBeenNthCalledWith(2, {
      mfaChallengeId: 'challenge-original',
      oneTimeCode: '111111'
    });
  });

  it('renders direct login errors and profile notices without entering MFA', async () => {
    const user = userEvent.setup();
    const onStatusNotice = vi.fn();
    const login = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'INVALID_CREDENTIALS',
        kind: 'invalid_credentials',
        message: 'The email or password is incorrect.',
        remainingAttemptsBeforeLockout: 8
      })
      .mockResolvedValueOnce({
        errorCode: 'PROFILE_UNAVAILABLE',
        kind: 'profile_unavailable',
        message: 'Profile data is incomplete.'
      });

    render(<LoginPage login={login} onStatusNotice={onStatusNotice} />);

    await user.type(screen.getByLabelText(/^email$/i), 'player@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    await waitFor(() => {
      expect(screen.getByText('The email or password is incorrect.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /log in/i }));
    await waitFor(() => {
      expect(screen.getByText(/profile access delayed/i)).toBeInTheDocument();
    });
    expect(onStatusNotice).toHaveBeenCalledWith('Profile data is incomplete.');
  });
});
