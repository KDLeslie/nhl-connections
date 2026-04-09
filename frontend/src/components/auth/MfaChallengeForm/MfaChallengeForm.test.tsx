/* Purpose: Verify the MFA challenge form submits the current authenticator code and feedback. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MfaChallengeForm } from './MfaChallengeForm';

describe('MfaChallengeForm', () => {
  it('submits the current authenticator code', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<MfaChallengeForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/authenticator code/i), '246810');
    await user.click(screen.getByRole('button', { name: /verify code/i }));

    expect(onSubmit).toHaveBeenCalledWith('246810');
  });

  it('renders verification errors and disabled state', () => {
    render(
      <MfaChallengeForm
        errorMessage="The one-time code is invalid."
        isSubmitting
        onSubmit={() => undefined}
      />
    );

    expect(screen.getByText('The one-time code is invalid.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /verifying/i })).toBeDisabled();
  });
});
