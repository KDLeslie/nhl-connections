/* Purpose: Render the List Teams in-match powerup toggle and popup content for the current player. */
import React from 'react';
import type { MatchPowerupListTeamsResult } from '../../../services/matchPowerupTypes';

export interface ListTeamsPowerupPopupProps {
  listTeamsResult: MatchPowerupListTeamsResult | null;
  selectedPowerupId: string | null;
}

/**
 * Render inline List Teams output for the current player's verified team history.
 */
export function ListTeamsPowerupPopup({ listTeamsResult, selectedPowerupId }: ListTeamsPowerupPopupProps) {
  if (selectedPowerupId !== 'list_teams' && !listTeamsResult) {
    return null;
  }

  const playerDisplayName = listTeamsResult?.currentPlayerDisplayName ?? 'current player';
  const teams = listTeamsResult?.teams ?? [];

  return (
    <section className="list-teams-powerup-popup" data-testid="list-teams-popup-shell">
      <section
        aria-label="List Teams panel"
        className="list-teams-powerup-popup__dialog"
        data-testid="list-teams-popup"
      >
        <h3>{`Teams and seasons played by ${playerDisplayName}`}</h3>
        {!listTeamsResult ? (
          <p data-testid="list-teams-popup-empty">Loading the player&apos;s verified team history...</p>
        ) : teams.length === 0 ? (
          <p data-testid="list-teams-popup-empty">
            No NHL teams are currently available for this player.
          </p>
        ) : (
          <ul data-testid="list-teams-popup-team-list">
            {teams.map((team, index) => (
              <li key={`${team.teamId}-${team.seasonLabel}-${index}`}>
                {`${team.teamDisplayName ?? team.teamId} (${team.seasonLabel})`}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
