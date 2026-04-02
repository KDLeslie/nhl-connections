/* Purpose: Verify UC-45 unavailable guidance banner rendering. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UnavailableGuidanceBanner } from './UnavailableGuidanceBanner';

describe('UnavailableGuidanceBanner', () => {
  it('renders guidance details when provided', () => {
    render(
      <UnavailableGuidanceBanner
        guidance={{
          nextStepText: 'Retry now.',
          reasonText: 'Duplicate checking is temporarily unavailable.',
          stateExpectationText: 'Match progress is unchanged.'
        }}
      />
    );

    expect(screen.getByTestId('submission-unavailable-guidance')).toBeInTheDocument();
    expect(screen.getByText('Retry now.')).toBeInTheDocument();
    expect(screen.getByText('Duplicate checking is temporarily unavailable.')).toBeInTheDocument();
    expect(screen.getByText('Match progress is unchanged.')).toBeInTheDocument();
  });

  it('renders nothing when guidance is missing', () => {
    const { container } = render(<UnavailableGuidanceBanner guidance={null} />);
    expect(container.firstChild).toBeNull();
  });
});
