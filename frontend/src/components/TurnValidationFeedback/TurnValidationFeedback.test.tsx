/* Purpose: Verify TurnValidationFeedback renders validating, accepted, rejected, repeated-warning, and idle states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TurnValidationFeedback } from './TurnValidationFeedback';

describe('TurnValidationFeedback', () => {
  it('renders nothing while idle', () => {
    const { container } = render(
      <TurnValidationFeedback status="idle" />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders validating and accepted copy', () => {
    const { rerender } = render(
      <TurnValidationFeedback status="validating" />
    );
    expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(/validating/i);

    rerender(
      <TurnValidationFeedback status="accepted" />
    );
    expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(/accepted/i);
  });

  it('renders rejected custom message and repeated compact warning copy', () => {
    const { rerender } = render(
      <TurnValidationFeedback
        message="Specific rejection reason."
        status="rejected"
      />
    );
    expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(
      /specific rejection reason/i
    );

    rerender(
      <TurnValidationFeedback
        message="Ignored"
        status="rejected"
        warningType="repeat_invalid_guess"
      />
    );
    expect(screen.getByTestId('turn-validation-feedback')).toHaveTextContent(
      /still invalid/i
    );
    expect(screen.getByTestId('turn-validation-feedback')).toHaveAttribute(
      'data-warning-type',
      'repeat_invalid_guess'
    );
  });
});
