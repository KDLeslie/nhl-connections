/* Purpose: Verify leaderboard status notices for loading, temporary failures, empty fallback paths, and non-notice states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LeaderboardStatusNotice } from './LeaderboardStatusNotice';

describe('LeaderboardStatusNotice', () => {
  it('renders loading state copy', () => {
    render(<LeaderboardStatusNotice panelState="loading" />);

    expect(screen.getByTestId('leaderboard-status-loading')).toBeInTheDocument();
  });

  it('renders temporary-unavailable state with auto and manual retry controls', async () => {
    const onManualRetry = vi.fn();

    render(
      <LeaderboardStatusNotice
        manualRetryAvailable
        message="Temporary outage"
        nextAutoRetrySeconds={5}
        onManualRetry={onManualRetry}
        panelState="temporary_unavailable"
        stateMessageKey="COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE"
      />
    );

    expect(screen.getByTestId('leaderboard-status-temporary-unavailable')).toHaveTextContent(
      'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE'
    );
    expect(screen.getByTestId('leaderboard-status-auto-retry')).toHaveTextContent('5s');

    await userEvent.click(screen.getByTestId('leaderboard-status-manual-retry'));
    expect(onManualRetry).toHaveBeenCalledTimes(1);
  });

  it('hides optional temporary-unavailable controls when they are not available', () => {
    render(
      <LeaderboardStatusNotice
        panelState="temporary_unavailable"
        stateMessageKey="COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE"
      />
    );

    expect(screen.queryByTestId('leaderboard-status-auto-retry')).not.toBeInTheDocument();
    expect(screen.queryByTestId('leaderboard-status-manual-retry')).not.toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-status-temporary-unavailable')).toHaveTextContent(
      /temporarily unavailable/i
    );
  });

  it('renders empty-state fallback actions and emits selected fallback view', async () => {
    const onSelectFallbackView = vi.fn();

    render(
      <LeaderboardStatusNotice
        availableFallbackViews={[
          {
            qualifier: null,
            scope: 'global'
          },
          {
            qualifier: null,
            scope: 'regional'
          },
          {
            qualifier: '2026',
            scope: 'seasonal'
          }
        ]}
        onSelectFallbackView={onSelectFallbackView}
        panelState="empty"
        stateMessageKey="COMPETITIVE_LEADERBOARD_EMPTY"
      />
    );

    expect(screen.getByTestId('leaderboard-status-empty')).toBeInTheDocument();
    expect(screen.getByText('Switch to regional leaderboard (default)')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('leaderboard-fallback-seasonal-2026'));
    expect(onSelectFallbackView).toHaveBeenCalledWith({
      qualifier: '2026',
      scope: 'seasonal'
    });
  });

  it('returns null for non-notice states', () => {
    const { container } = render(<LeaderboardStatusNotice panelState="loaded" />);

    expect(container).toBeEmptyDOMElement();
  });
});
