/* Purpose: Verify the login form submits the current credentials and remember-me preference. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('submits the current email, password, and remember-me values', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<LoginForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/email/i), 'player@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1');
    await user.click(screen.getByLabelText(/remember me/i));
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'player@example.com',
      password: 'StrongPass1',
      rememberMe: true
    });
  });

  it('renders a submission error and disabled state while submitting', () => {
    render(
      <LoginForm
        isSubmitting
        onSubmit={() => undefined}
        submissionError="The email or password is incorrect."
      />
    );

    expect(screen.getByText('The email or password is incorrect.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled();
  });
});
