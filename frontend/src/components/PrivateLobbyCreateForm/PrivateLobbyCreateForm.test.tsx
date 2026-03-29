/* Purpose: Verify the private-lobby create form collects settings and forwards them to the page layer. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrivateLobbyCreateForm } from './PrivateLobbyCreateForm';

describe('PrivateLobbyCreateForm', () => {
  it('submits the selected lobby settings and powerup slot count', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PrivateLobbyCreateForm onSubmit={onSubmit} />);

    await user.clear(screen.getByLabelText(/maximum players/i));
    await user.type(screen.getByLabelText(/maximum players/i), '3');
    await user.clear(screen.getByLabelText(/turn timer/i));
    await user.type(screen.getByLabelText(/turn timer/i), '90');
    await user.clear(screen.getByLabelText(/powerup slots per player/i));
    await user.type(screen.getByLabelText(/powerup slots per player/i), '6');
    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      maxPlayers: 3,
      powerupSlotsPerPlayer: 6,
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

  it('submits default settings when unchanged', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PrivateLobbyCreateForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    });
  });
});
