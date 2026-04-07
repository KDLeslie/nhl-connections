/* Purpose: Verify UC-16 fallback notice behavior for absent and available text-only opponent usage content. */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OpponentPowerupFallbackNotice } from './OpponentPowerupFallbackNotice';

describe('OpponentPowerupFallbackNotice', () => {
  it('renders nothing without a fallback notice', () => {
    render(<OpponentPowerupFallbackNotice notice={null} />);

    expect(screen.queryByTestId('opponent-powerup-fallback-notice')).toBeNull();
  });

  it('renders fallback headline and summary when text mode is active', () => {
    render(
      <OpponentPowerupFallbackNotice
        notice={{
          effectSummary: 'Target Lock prevented one action this turn.',
          headlineText: 'account:opponent used Target Lock.',
          usageOutcomeId: 'usage-1'
        }}
      />
    );

    expect(screen.getByTestId('opponent-powerup-fallback-headline')).toHaveTextContent(
      'used Target Lock'
    );
    expect(screen.getByTestId('opponent-powerup-fallback-summary')).toHaveTextContent(
      'prevented one action'
    );
  });
});
