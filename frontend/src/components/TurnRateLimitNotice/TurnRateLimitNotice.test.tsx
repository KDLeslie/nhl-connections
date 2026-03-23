/* Purpose: Verify TurnRateLimitNotice renders countdown text only while cooldown metadata is available. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TurnRateLimitNotice } from './TurnRateLimitNotice';

describe('TurnRateLimitNotice', () => {
  it('renders nothing when cooldownUntil is missing', () => {
    const { container } = render(
      <TurnRateLimitNotice
        cooldownUntil={null}
        message="Too many guesses."
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders message and rounded cooldown seconds when cooldown is active', () => {
    render(
      <TurnRateLimitNotice
        cooldownUntil="2026-03-20T18:00:03.000Z"
        currentTime={new Date('2026-03-20T18:00:01.500Z')}
        message="Too many guesses."
      />
    );

    expect(screen.getByTestId('turn-rate-limit-notice')).toHaveTextContent(
      /too many guesses\..*cooldown: 2s/i
    );
  });

  it('floors expired cooldowns at zero seconds', () => {
    render(
      <TurnRateLimitNotice
        cooldownUntil="2026-03-20T18:00:00.000Z"
        currentTime={new Date('2026-03-20T18:00:05.000Z')}
        message="Too many guesses."
      />
    );

    expect(screen.getByTestId('turn-rate-limit-notice')).toHaveTextContent(/cooldown: 0s/i);
  });
});
