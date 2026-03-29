/* Purpose: Verify UC-12 powerup option cards render available and mode-ineligible states with deterministic toggle behavior. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createPrematchOptionMock } from '../../../../tests/prematchPowerupLoadoutMocks';
import { PowerupOptionCard } from './PowerupOptionCard';

describe('PowerupOptionCard', () => {
  it('renders an available option and toggles selection when clicked', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <PowerupOptionCard
        isSelected={false}
        onToggle={onToggle}
        option={createPrematchOptionMock({
          powerupId: 'powerup-double-down'
        })}
      />
    );

    expect(screen.getByText('Available')).toBeInTheDocument();
    await user.click(screen.getByTestId('powerup-toggle-powerup-double-down'));
    expect(onToggle).toHaveBeenCalledWith('powerup-double-down', true);
  });

  it('shows mode-ineligible explanation and disables new selection for unavailable options', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <PowerupOptionCard
        isSelected={false}
        onToggle={onToggle}
        option={createPrematchOptionMock({
          availabilityState: 'mode_ineligible',
          powerupId: 'powerup-time-warp',
          selectable: false,
          unavailabilityReason: 'Time Warp is unavailable in ranked head-to-head mode.'
        })}
      />
    );

    expect(screen.getByTestId('powerup-status-powerup-time-warp')).toHaveTextContent(
      /unavailable in ranked head-to-head mode/i
    );
    expect(screen.getByTestId('powerup-toggle-powerup-time-warp')).toBeDisabled();
    await user.click(screen.getByTestId('powerup-toggle-powerup-time-warp'));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('uses the default unavailable message when mode-ineligible reason is missing', () => {
    const onToggle = vi.fn();
    render(
      <PowerupOptionCard
        isSelected={false}
        onToggle={onToggle}
        option={createPrematchOptionMock({
          availabilityState: 'mode_ineligible',
          powerupId: 'powerup-time-warp',
          selectable: false,
          unavailabilityReason: null
        })}
      />
    );

    expect(screen.getByTestId('powerup-status-powerup-time-warp')).toHaveTextContent(
      /unavailable for this mode/i
    );
  });

  it('keeps remove action available for selected options and supports external disabled state', () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <PowerupOptionCard
        isSelected={true}
        onToggle={onToggle}
        option={createPrematchOptionMock({
          availabilityState: 'mode_ineligible',
          powerupId: 'powerup-time-warp',
          selectable: false,
          unavailabilityReason: 'Unavailable in current mode.'
        })}
      />
    );

    expect(screen.getByTestId('powerup-toggle-powerup-time-warp')).not.toBeDisabled();
    expect(screen.getByTestId('powerup-toggle-powerup-time-warp')).toHaveTextContent('Remove');

    rerender(
      <PowerupOptionCard
        disabled={true}
        isSelected={true}
        onToggle={onToggle}
        option={createPrematchOptionMock({
          powerupId: 'powerup-double-down'
        })}
      />
    );

    expect(screen.getByTestId('powerup-toggle-powerup-double-down')).toBeDisabled();
  });
});
