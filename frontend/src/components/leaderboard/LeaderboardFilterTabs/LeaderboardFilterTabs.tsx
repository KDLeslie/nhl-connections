/* Purpose: Render UC-29 leaderboard view tabs for global, regional, and seasonal scope selection. */
import React from 'react';
import type { CompetitiveLeaderboardScope } from '../../../services/competitiveLeaderboardApi';
import type { CompetitiveLeaderboardViewSelection } from '../../../state/competitiveLeaderboardState';

export interface LeaderboardFilterTabsProps {
  activeScope: CompetitiveLeaderboardScope;
  disabled?: boolean;
  onViewSelected: (view: CompetitiveLeaderboardViewSelection) => void;
  regionalQualifier?: string;
  seasonalQualifier?: string;
}

/**
 * Render filter tabs that keep one active leaderboard scope at a time.
 */
export function LeaderboardFilterTabs({
  activeScope,
  disabled = false,
  onViewSelected,
  regionalQualifier = 'na',
  seasonalQualifier = String(new Date().getUTCFullYear())
}: LeaderboardFilterTabsProps) {
  return (
    <div aria-label="Leaderboard view filters" className="leaderboard-filter-tabs" role="tablist">
      <button
        aria-pressed={activeScope === 'global'}
        className="leaderboard-filter-tabs__button"
        data-testid="leaderboard-tab-global"
        disabled={disabled}
        onClick={() => {
          onViewSelected({
            qualifier: null,
            scope: 'global'
          });
        }}
        type="button"
      >
        Global
      </button>
      <button
        aria-pressed={activeScope === 'regional'}
        className="leaderboard-filter-tabs__button"
        data-testid="leaderboard-tab-regional"
        disabled={disabled}
        onClick={() => {
          onViewSelected({
            qualifier: regionalQualifier,
            scope: 'regional'
          });
        }}
        type="button"
      >
        Regional
      </button>
      <button
        aria-pressed={activeScope === 'seasonal'}
        className="leaderboard-filter-tabs__button"
        data-testid="leaderboard-tab-seasonal"
        disabled={disabled}
        onClick={() => {
          onViewSelected({
            qualifier: seasonalQualifier,
            scope: 'seasonal'
          });
        }}
        type="button"
      >
        Seasonal
      </button>
    </div>
  );
}
