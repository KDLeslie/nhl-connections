/* Purpose: Verify the registration form renders player feedback and provisions optional TOTP MFA setup. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RegistrationForm } from './RegistrationForm';

describe('RegistrationForm', () => {
  it('submits the current field values', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<RegistrationForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/username/i), 'demo_user');
    await user.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'demo@example.com',
      mfaCode: '',
      mfaEnabled: false,
      mfaSetupId: '',
      password: 'StrongPass1',
      username: 'demo_user'
    });
  });

  it('renders field, submission, throttle, and failure feedback', () => {
    render(
      <RegistrationForm
        creationFailureMessage="Account creation failed."
        fieldErrors={[
          {
            field: 'username',
            message: 'Username is already taken.',
            reason: 'duplicate_username'
          },
          {
            field: 'email',
            message: 'Email is already in use.',
            reason: 'duplicate_email'
          },
          {
            field: 'password',
            message: 'Password does not meet complexity requirements.',
            reason: 'weak_password'
          }
        ]}
        isSubmitting
        onSubmit={() => undefined}
        submissionError="Please review the form."
        throttleState={{
          retryAfterHuman: 'Try again in 15 minutes 0 seconds.',
          retryAfterSeconds: 900
        }}
      />
    );

    expect(screen.getByText('Username is already taken.')).toBeInTheDocument();
    expect(screen.getByText('Email is already in use.')).toBeInTheDocument();
    expect(
      screen.getByText('Password does not meet complexity requirements.')
    ).toBeInTheDocument();
    expect(screen.getByText('Please review the form.')).toBeInTheDocument();
    expect(screen.getByText(/temporarily throttled/i)).toBeInTheDocument();
    expect(screen.getByText('Account creation failed.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
  });

  it('collects account details first, then prepares MFA setup before final submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const requestMfaSetup = vi.fn().mockResolvedValue({
      accountName: 'demo_user',
      expiresAt: '2026-04-09T18:10:00.000Z',
      issuer: 'NHL Connect',
      manualEntryKey: 'JBSWY3DPEHPK3PXP',
      mfaMethod: 'totp',
      periodSeconds: 30,
      provisioningUri: 'otpauth://totp/NHL%20Connect%3Ademo_user?secret=JBSWY3DPEHPK3PXP',
      qrCodeSvg: '<svg><rect /></svg>',
      setupId: 'setup-1'
    });

    render(
      <RegistrationForm
        fieldErrors={[
          {
            field: 'mfaCode',
            message: 'Enter the current authenticator code.',
            reason: 'invalid_mfa_code'
          }
        ]}
        onSubmit={onSubmit}
        requestMfaSetup={requestMfaSetup}
      />
    );

    await user.type(screen.getByLabelText(/username/i), 'demo_user');
    await user.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await user.click(screen.getByRole('button', { name: /continue to mfa setup/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /set up authenticator/i })).toBeInTheDocument();
    });
    expect(requestMfaSetup).toHaveBeenCalledWith({
      email: 'demo@example.com',
      username: 'demo_user'
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter the current authenticator code.')).toBeInTheDocument();
    expect(screen.getByText(/manual entry key: JBSWY3DPEHPK3PXP/i)).toBeInTheDocument();
    expect(screen.getByText(/account label: demo_user/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/authenticator code/i), '123456');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'demo@example.com',
      mfaCode: '123456',
      mfaEnabled: true,
      mfaSetupId: 'setup-1',
      password: 'StrongPass1',
      username: 'demo_user'
    });

    await user.click(screen.getByRole('button', { name: /back to account details/i }));
    expect(screen.queryByLabelText(/authenticator code/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toHaveValue('demo_user');
  });

  it('requires username, email, and password before MFA setup can begin', async () => {
    const user = userEvent.setup();
    const requestMfaSetup = vi.fn();

    render(
      <RegistrationForm
        fieldErrors={[
          {
            field: 'username',
            message: 'Username is already taken.',
            reason: 'duplicate_username'
          }
        ]}
        onSubmit={() => undefined}
        requestMfaSetup={requestMfaSetup}
      />
    );

    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await user.click(screen.getByRole('button', { name: /continue to mfa setup/i }));

    expect(requestMfaSetup).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a username before setting up MFA.')).toBeInTheDocument();
    expect(screen.getByText('Enter an email before setting up MFA.')).toBeInTheDocument();
    expect(screen.getByText('Enter a password before setting up MFA.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/username/i), 'demo_user');
    expect(screen.queryByText('Enter a username before setting up MFA.')).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('renders setup failures and QR fallback messaging during the MFA step', async () => {
    const user = userEvent.setup();
    const requestMfaSetup = vi
      .fn()
      .mockRejectedValueOnce(new Error('setup failed'))
      .mockResolvedValueOnce({
        accountName: 'demo_user',
        expiresAt: '2026-04-09T18:10:00.000Z',
        issuer: 'NHL Connect',
        manualEntryKey: 'JBSWY3DPEHPK3PXP',
        mfaMethod: 'totp',
        periodSeconds: 30,
        provisioningUri: 'otpauth://totp/NHL%20Connect%3Ademo_user?secret=JBSWY3DPEHPK3PXP',
        qrCodeSvg: null,
        setupId: 'setup-2'
      });

    render(<RegistrationForm onSubmit={() => undefined} requestMfaSetup={requestMfaSetup} />);

    await user.type(screen.getByLabelText(/username/i), 'demo_user');
    await user.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await user.click(screen.getByRole('button', { name: /continue to mfa setup/i }));

    await waitFor(() => {
      expect(
        screen.getByText('We could not prepare MFA setup right now. Please try again.')
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /continue to mfa setup/i }));

    await waitFor(() => {
      expect(screen.getByText(/qr code preview is unavailable/i)).toBeInTheDocument();
    });
  });

  it('surfaces MFA setup field errors and handles refresh failures from the authenticator step', async () => {
    const user = userEvent.setup();
    const requestMfaSetup = vi
      .fn()
      .mockResolvedValueOnce({
        accountName: 'demo_user',
        expiresAt: '2026-04-09T18:10:00.000Z',
        issuer: 'NHL Connect',
        manualEntryKey: 'JBSWY3DPEHPK3PXP',
        mfaMethod: 'totp',
        periodSeconds: 30,
        provisioningUri: 'otpauth://totp/NHL%20Connect%3Ademo_user?secret=JBSWY3DPEHPK3PXP',
        qrCodeSvg: '<svg><rect /></svg>',
        setupId: 'setup-3'
      })
      .mockRejectedValueOnce(new Error('refresh failed'));

    render(
      <RegistrationForm
        fieldErrors={[
          {
            field: 'mfaSetupId',
            message: 'Your authenticator setup expired. Generate a new MFA setup and try again.',
            reason: 'invalid_mfa_setup'
          }
        ]}
        onSubmit={() => undefined}
        requestMfaSetup={requestMfaSetup}
      />
    );

    await user.type(screen.getByLabelText(/username/i), 'demo_user');
    await user.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await user.click(screen.getByRole('button', { name: /continue to mfa setup/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Your authenticator setup expired. Generate a new MFA setup and try again.')
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /refresh mfa setup/i }));

    await waitFor(() => {
      expect(
        screen.getByText('We could not prepare MFA setup right now. Please try again.')
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/manual entry key:/i)).not.toBeInTheDocument();
  });

  it('returns to account details when account field errors arrive during the MFA step', async () => {
    const user = userEvent.setup();
    const requestMfaSetup = vi.fn().mockResolvedValue({
      accountName: 'demo_user',
      expiresAt: '2026-04-09T18:10:00.000Z',
      issuer: 'NHL Connect',
      manualEntryKey: 'JBSWY3DPEHPK3PXP',
      mfaMethod: 'totp',
      periodSeconds: 30,
      provisioningUri: 'otpauth://totp/NHL%20Connect%3Ademo_user?secret=JBSWY3DPEHPK3PXP',
      qrCodeSvg: '<svg><rect /></svg>',
      setupId: 'setup-4'
    });

    const { rerender } = render(
      <RegistrationForm onSubmit={() => undefined} requestMfaSetup={requestMfaSetup} />
    );

    await user.type(screen.getByLabelText(/username/i), 'demo_user');
    await user.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass1');
    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await user.click(screen.getByRole('button', { name: /continue to mfa setup/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /set up authenticator/i })).toBeInTheDocument();
    });

    rerender(
      <RegistrationForm
        fieldErrors={[
          {
            field: 'username',
            message: 'Username is already taken.',
            reason: 'duplicate_username'
          }
        ]}
        onSubmit={() => undefined}
        requestMfaSetup={requestMfaSetup}
      />
    );

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /set up authenticator/i })).not.toBeInTheDocument();
    });
    expect(screen.getByLabelText(/username/i)).toHaveValue('demo_user');
    expect(screen.getByText('Username is already taken.')).toBeInTheDocument();
  });
});
