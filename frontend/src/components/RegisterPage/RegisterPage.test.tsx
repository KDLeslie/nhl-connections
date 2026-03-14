/* Purpose: Verify the page-level registration flow handles success and failure result branches. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RegistrationResult } from '../../services/registrationService';
import { RegisterPage } from './RegisterPage';

async function submitRegistration(result: RegistrationResult) {
  const user = userEvent.setup();
  const onRegistered = vi.fn();
  const submitHandler = vi.fn().mockResolvedValue(result);

  render(<RegisterPage onRegistered={onRegistered} submitRegistration={submitHandler} />);

  await user.type(screen.getByLabelText(/username/i), 'demo_user');
  await user.type(screen.getByLabelText(/email/i), 'demo@example.com');
  await user.type(screen.getByLabelText(/password/i), 'StrongPass1');
  await user.click(screen.getByRole('button', { name: /create account/i }));

  return { onRegistered, submitHandler };
}

describe('RegisterPage', () => {
  it('shows the success state and notifies listeners after registration succeeds', async () => {
    const { onRegistered, submitHandler } = await submitRegistration({
      accountId: 'account-1',
      idempotentReplay: false,
      kind: 'success',
      matchHistoryEnabled: true,
      message: 'Your player account has been created successfully.',
      role: 'registered_user',
      status: 'active'
    });

    await waitFor(() => {
      expect(screen.getByText('Account Ready')).toBeInTheDocument();
    });

    expect(submitHandler).toHaveBeenCalledOnce();
    expect(onRegistered).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'account-1',
        role: 'registered_user'
      })
    );
  });

  it('renders validation, throttle, and creation-failure feedback states', async () => {
    const validationUser = userEvent.setup();
    const validationSubmit = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'duplicate_email',
        fieldErrors: [
          {
            field: 'email',
            message: 'Email is already in use.',
            reason: 'duplicate_email'
          }
        ],
        kind: 'validation_error',
        message: 'The registration details are already in use.'
      })
      .mockResolvedValueOnce({
        errorCode: 'throttled',
        kind: 'throttled',
        message: 'Too many failed registration attempts.',
        retryAfterHuman: 'Try again in 15 minutes 0 seconds.',
        retryAfterSeconds: 900
      })
      .mockResolvedValueOnce({
        errorCode: 'ACCOUNT_CREATION_FAILED',
        kind: 'creation_failure',
        message: 'Please retry shortly.',
        retryable: true
      })
      .mockRejectedValueOnce(new Error('network'));

    render(<RegisterPage submitRegistration={validationSubmit} />);

    await validationUser.type(screen.getByLabelText(/username/i), 'demo_user');
    await validationUser.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await validationUser.type(screen.getByLabelText(/password/i), 'StrongPass1');

    await validationUser.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Email is already in use.')).toBeInTheDocument();
    });

    await validationUser.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/temporarily throttled/i)).toBeInTheDocument();
    });

    await validationUser.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Please retry shortly.')).toBeInTheDocument();
    });

    await validationUser.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(
        screen.getByText('We could not complete registration. Please try again.')
      ).toBeInTheDocument();
    });
  });
});
