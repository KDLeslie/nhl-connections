/* Purpose: Verify UC-13 target picker behavior for option rendering, selection callbacks, and disabled state. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PowerupTargetPicker } from './PowerupTargetPicker';

describe('PowerupTargetPicker', () => {
  it('renders available target options and reports user selection', () => {
    const onSelectTarget = vi.fn();

    render(
      <PowerupTargetPicker
        onSelectTarget={onSelectTarget}
        selectedTargetParticipantId={null}
        targets={[
          { label: 'Guest One', participantId: 'guest-1' },
          { label: 'Guest Two', participantId: 'guest-2' }
        ]}
      />
    );

    const picker = screen.getByTestId('powerup-target-picker');
    fireEvent.change(picker, {
      target: {
        value: 'guest-2'
      }
    });

    expect(screen.getByRole('option', { name: 'Guest One' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Guest Two' })).toBeInTheDocument();
    expect(onSelectTarget).toHaveBeenCalledWith('guest-2');
  });

  it('supports disabled mode for in-flight activations', () => {
    render(
      <PowerupTargetPicker
        disabled
        onSelectTarget={() => {}}
        selectedTargetParticipantId="guest-1"
        targets={[{ label: 'Guest One', participantId: 'guest-1' }]}
      />
    );

    expect(screen.getByTestId('powerup-target-picker')).toBeDisabled();
  });
});
