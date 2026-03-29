/* Purpose: Verify UC-15 fallback notice behavior for absent and recovered feedback states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PowerupFallbackNotice } from './PowerupFallbackNotice';

describe('PowerupFallbackNotice', () => {
  it('renders nothing when no fallback notice is present', () => {
    render(<PowerupFallbackNotice notice={null} />);

    expect(screen.queryByTestId('powerup-fallback-notice')).toBeNull();
  });

  it('renders fallback messaging when recovery occurs', () => {
    render(
      <PowerupFallbackNotice
        notice={{
          fallbackNoticeText:
            'A powerup outcome was received with incomplete details. The latest state was restored.',
          feedbackOutcomeId: 'feedback-1',
          summaryMessage: 'Momentum Boost applied successfully.'
        }}
      />
    );

    expect(screen.getByTestId('powerup-fallback-message')).toHaveTextContent(
      'latest state was restored'
    );
    expect(screen.getByTestId('powerup-fallback-summary')).toHaveTextContent(
      'Momentum Boost applied successfully.'
    );
  });
});
