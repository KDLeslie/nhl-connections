/* Purpose: Verify leaderboard filter-tab interactions for scope switching and disabled behavior. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LeaderboardFilterTabs } from './LeaderboardFilterTabs';

describe('LeaderboardFilterTabs', () => {
  it('emits global scope selection with a null qualifier', async () => {
    const onViewSelected = vi.fn();

    render(<LeaderboardFilterTabs activeScope="regional" onViewSelected={onViewSelected} />);

    await userEvent.click(screen.getByTestId('leaderboard-tab-global'));

    expect(onViewSelected).toHaveBeenCalledWith({
      qualifier: null,
      scope: 'global'
    });
  });

  it('renders active state and emits selected scope with qualifiers', async () => {
    const onViewSelected = vi.fn();

    render(
      <LeaderboardFilterTabs
        activeScope="global"
        onViewSelected={onViewSelected}
        regionalQualifier="eu"
        seasonalQualifier="2026"
      />
    );

    expect(screen.getByTestId('leaderboard-tab-global')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByTestId('leaderboard-tab-regional'));
    await userEvent.click(screen.getByTestId('leaderboard-tab-seasonal'));

    expect(onViewSelected).toHaveBeenNthCalledWith(1, {
      qualifier: 'eu',
      scope: 'regional'
    });
    expect(onViewSelected).toHaveBeenNthCalledWith(2, {
      qualifier: '2026',
      scope: 'seasonal'
    });
  });

  it('uses default qualifiers and blocks interaction when disabled', async () => {
    const onViewSelected = vi.fn();

    render(
      <LeaderboardFilterTabs activeScope="regional" disabled onViewSelected={onViewSelected} />
    );

    expect(screen.getByTestId('leaderboard-tab-regional')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('leaderboard-tab-global')).toBeDisabled();

    await userEvent.click(screen.getByTestId('leaderboard-tab-global'));
    expect(onViewSelected).not.toHaveBeenCalled();
  });
});
