/* Purpose: Verify the private-lobby create form collects settings and forwards them to the page layer. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrivateLobbyCreateForm } from './PrivateLobbyCreateForm';

describe('PrivateLobbyCreateForm', () => {
  it('submits the selected lobby settings and rule variants', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PrivateLobbyCreateForm onSubmit={onSubmit} />);

    await user.clear(screen.getByLabelText(/maximum players/i));
    await user.type(screen.getByLabelText(/maximum players/i), '3');
    await user.clear(screen.getByLabelText(/turn timer/i));
    await user.type(screen.getByLabelText(/turn timer/i), '90');
    await user.clear(screen.getByLabelText(/match timer/i));
    await user.type(screen.getByLabelText(/match timer/i), '20');
    await user.click(screen.getByLabelText(/captains pick/i));
    await user.click(screen.getByLabelText(/team shuffle/i));
    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      matchTimerMinutes: 20,
      maxPlayers: 3,
      ruleVariants: ['captains_pick', 'team_shuffle'],
      turnTimerSeconds: 90
    });
  });

  it('renders submission and validation states', () => {
    render(
      <PrivateLobbyCreateForm
        errorMessage="Pick between 2 and 4 players."
        isSubmitting
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Pick between 2 and 4 players.');
    expect(screen.getByRole('button', { name: /creating lobby/i })).toBeDisabled();
  });

  it('lets players toggle a selected rule variant back off', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PrivateLobbyCreateForm onSubmit={onSubmit} />);

    await user.click(screen.getByLabelText(/captains pick/i));
    await user.click(screen.getByLabelText(/captains pick/i));
    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      matchTimerMinutes: 15,
      maxPlayers: 4,
      ruleVariants: [],
      turnTimerSeconds: 45
    });
  });
});
