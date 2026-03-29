/* Purpose: Verify duplicate-friendly +/- powerup loadout selection and save wiring. */
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrivateLobbyPowerupLoadoutPanel } from './PrivateLobbyPowerupLoadoutPanel';
import type { PrivateLobbyLoadoutState } from '../../types/lobby';

const baseLoadoutState: PrivateLobbyLoadoutState = {
  powerupOptions: [
    {
      description: 'Skip your turn and immediately pass play to the next player.',
      displayName: 'Skip',
      powerupId: 'skip'
    },
    {
      description: 'Block selected players or teams from being used on this turn.',
      displayName: 'Block',
      powerupId: 'block'
    }
  ],
  selectedPowerupIds: [],
  selectionLimit: 3,
  setupWindowState: 'open'
};

function invokeReactClick(element: HTMLElement) {
  const reactPropsKey = Object.keys(element).find((key) => key.startsWith('__reactProps$'));
  if (!reactPropsKey) {
    throw new Error('Expected React props to exist on the rendered element.');
  }

  const reactPropsRecord = element as unknown as Record<string, unknown>;
  const reactProps = reactPropsRecord[reactPropsKey] as
    | {
        onClick?: () => void;
      }
    | undefined;

  if (typeof reactProps?.onClick !== 'function') {
    throw new Error('Expected a React onClick handler for this element.');
  }

  act(() => {
    reactProps.onClick?.();
  });
}

describe('PrivateLobbyPowerupLoadoutPanel', () => {
  it('opens the loadout panel on demand when loadout state is not yet loaded', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={null}
        onRefresh={onRefresh}
        onSave={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /open powerup loadout/i }));

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('shows the configured fallback selection limit before loadout state is opened', () => {
    render(
      <PrivateLobbyPowerupLoadoutPanel
        initialSelectionLimit={2}
        loadoutState={null}
        onRefresh={vi.fn()}
        onSave={vi.fn()}
      />
    );

    expect(
      screen.getByText('Choose up to 2 powerups for this match. Duplicate picks are allowed.')
    ).toBeInTheDocument();
  });

  it('shows loading copy and alert text when opening loadout is in progress with an error', () => {
    render(
      <PrivateLobbyPowerupLoadoutPanel
        errorMessage="Failed to load powerup options."
        isLoading
        loadoutState={null}
        onRefresh={vi.fn()}
        onSave={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Loading Powerups' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(/failed to load powerup options/i);
  });

  it('supports duplicate selections and saves the full selected list', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={baseLoadoutState}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const blockCard = screen.getByText('Block').closest('article');
    const skipCard = screen.getByText('Skip').closest('article');
    if (!blockCard || !skipCard) {
      throw new Error('Expected powerup cards to render.');
    }

    await user.click(within(blockCard).getByRole('button', { name: '+' }));
    await user.click(within(blockCard).getByRole('button', { name: '+' }));
    await user.click(within(skipCard).getByRole('button', { name: '+' }));
    await user.click(screen.getByRole('button', { name: /save loadout/i }));

    expect(onSave).toHaveBeenCalledWith(['block', 'block', 'skip']);
  });

  it('supports removing an existing selected powerup before saving', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip']
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const skipCard = screen.getByText('Skip').closest('article');
    if (!skipCard) {
      throw new Error('Expected the Skip powerup card to render.');
    }

    expect(within(skipCard).getByText('Selected: 1')).toBeInTheDocument();

    await user.click(within(skipCard).getByRole('button', { name: '-' }));
    expect(within(skipCard).getByText('Selected: 0')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save loadout/i }));

    expect(onSave).toHaveBeenCalledWith([]);
  });

  it('shows locked setup messaging when the setup window has closed', () => {
    render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['block'],
          setupWindowState: 'locked'
        }}
        onRefresh={vi.fn()}
        onSave={vi.fn()}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/loadout is locked because gameplay is active/i);
  });

  it('keeps handlers no-op behind disabled controls for over-limit, locked remove, and locked save guards', () => {
    const onSave = vi.fn();

    const { rerender } = render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip'],
          selectionLimit: 1
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const skipCardOpen = screen.getByText('Skip').closest('article');
    if (!skipCardOpen) {
      throw new Error('Expected the Skip powerup card to render.');
    }
    const openAddButton = within(skipCardOpen).getByRole('button', { name: '+' });
    expect(openAddButton).toBeDisabled();

    fireEvent.click(openAddButton);
    expect(screen.getByRole('status')).toHaveTextContent(/selection limit is 1/i);

    rerender(
      <PrivateLobbyPowerupLoadoutPanel
        isSaving
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip'],
          setupWindowState: 'locked'
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const skipCardLocked = screen.getByText('Skip').closest('article');
    if (!skipCardLocked) {
      throw new Error('Expected the Skip powerup card to render while locked.');
    }
    const lockedRemoveButton = within(skipCardLocked).getByRole('button', { name: '-' });
    const lockedSaveButton = screen.getByRole('button', { name: /saving loadout/i });
    expect(lockedRemoveButton).toBeDisabled();
    expect(lockedSaveButton).toBeDisabled();

    fireEvent.click(lockedRemoveButton);
    fireEvent.click(lockedSaveButton);

    expect(onSave).not.toHaveBeenCalled();
    expect(within(skipCardLocked).getByText('Selected: 1')).toBeInTheDocument();
  });

  it('covers defensive guard paths when disabled controls are force-enabled in tests', () => {
    const onSave = vi.fn();
    const { rerender } = render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip'],
          selectionLimit: 1
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const openSkipCard = screen.getByText('Skip').closest('article');
    if (!openSkipCard) {
      throw new Error('Expected the Skip powerup card to render.');
    }
    const overLimitAddButton = within(openSkipCard).getByRole('button', { name: '+' });
    expect(overLimitAddButton).toBeDisabled();

    invokeReactClick(overLimitAddButton);
    expect(screen.getByRole('status')).toHaveTextContent(/selection limit is 1/i);

    const openSaveButton = screen.getByRole('button', { name: /save loadout/i });
    expect(openSaveButton).toBeDisabled();
    invokeReactClick(openSaveButton);
    expect(onSave).not.toHaveBeenCalled();

    rerender(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip'],
          setupWindowState: 'locked'
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const lockedSkipCard = screen.getByText('Skip').closest('article');
    if (!lockedSkipCard) {
      throw new Error('Expected the Skip powerup card to render while locked.');
    }
    const lockedRemoveButton = within(lockedSkipCard).getByRole('button', { name: '-' });
    expect(lockedRemoveButton).toBeDisabled();

    invokeReactClick(lockedRemoveButton);
    expect(within(lockedSkipCard).getByText('Selected: 1')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('returns early when removing a powerup that is not selected and when adding while setup is locked', () => {
    const onSave = vi.fn();
    const { rerender } = render(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip'],
          selectionLimit: 3
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const openBlockCard = screen.getByText('Block').closest('article');
    if (!openBlockCard) {
      throw new Error('Expected the Block powerup card to render.');
    }
    const removeUnselectedBlockButton = within(openBlockCard).getByRole('button', { name: '-' });
    expect(removeUnselectedBlockButton).toBeDisabled();

    invokeReactClick(removeUnselectedBlockButton);
    expect(within(openBlockCard).getByText('Selected: 0')).toBeInTheDocument();
    expect(screen.getByText('Selected 1 of 3')).toBeInTheDocument();

    rerender(
      <PrivateLobbyPowerupLoadoutPanel
        loadoutState={{
          ...baseLoadoutState,
          selectedPowerupIds: ['skip'],
          selectionLimit: 3,
          setupWindowState: 'locked'
        }}
        onRefresh={vi.fn()}
        onSave={onSave}
      />
    );

    const lockedBlockCard = screen.getByText('Block').closest('article');
    if (!lockedBlockCard) {
      throw new Error('Expected the Block powerup card to render while locked.');
    }
    const lockedAddButton = within(lockedBlockCard).getByRole('button', { name: '+' });
    expect(lockedAddButton).toBeDisabled();

    invokeReactClick(lockedAddButton);
    expect(screen.getByText('Selected 1 of 3')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});
