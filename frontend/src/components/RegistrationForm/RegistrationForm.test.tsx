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

  it('supports optional MFA entry and clears the code when MFA is disabled', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const requestMfaSetup = vi.fn().mockResolvedValue({
      accountName: 'new-account',
      expiresAt: '2026-04-09T18:10:00.000Z',
      issuer: 'NHL Connect',
      manualEntryKey: 'JBSWY3DPEHPK3PXP',
      mfaMethod: 'totp',
      periodSeconds: 30,
      provisioningUri: 'otpauth://totp/NHL%20Connect%3Anew-account?secret=JBSWY3DPEHPK3PXP',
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

    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await waitFor(() => {
      expect(screen.getByLabelText(/authenticator code/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Enter the current authenticator code.')).toBeInTheDocument();
    expect(screen.getByText(/manual entry key: JBSWY3DPEHPK3PXP/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/authenticator code/i), '123456');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: '',
      mfaCode: '123456',
      mfaEnabled: true,
      mfaSetupId: 'setup-1',
      password: '',
      username: ''
    });

    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    expect(screen.queryByLabelText(/authenticator code/i)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/enable mfa on this account/i));
    await waitFor(() => {
      expect(screen.getByLabelText(/authenticator code/i)).toHaveValue('');
    });
    expect(
      screen.getByText('Enter the current authenticator code.')
    ).toBeInTheDocument();
  });

  it('does not render an MFA error when the field is enabled without one', async () => {
    const user = userEvent.setup();
    const requestMfaSetup = vi.fn().mockResolvedValue({
      accountName: 'new-account',
      expiresAt: '2026-04-09T18:10:00.000Z',
      issuer: 'NHL Connect',
      manualEntryKey: 'JBSWY3DPEHPK3PXP',
      mfaMethod: 'totp',
      periodSeconds: 30,
      provisioningUri: 'otpauth://totp/NHL%20Connect%3Anew-account?secret=JBSWY3DPEHPK3PXP',
      qrCodeSvg: null,
      setupId: 'setup-2'
    });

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

    await waitFor(() => {
      expect(screen.getByLabelText(/authenticator code/i)).toBeInTheDocument();
    });
    expect(
      screen.queryByText('Enter the current authenticator code.')
    ).not.toBeInTheDocument();
  });
});
