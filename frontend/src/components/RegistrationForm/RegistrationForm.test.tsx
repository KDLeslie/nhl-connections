/* Purpose: Verify the registration form renders player feedback and submits current field values. */
import React from 'react';
import { render, screen } from '@testing-library/react';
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
});
