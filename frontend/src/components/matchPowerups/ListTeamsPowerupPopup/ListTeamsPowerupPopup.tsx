/* Purpose: Render the List Teams in-match powerup toggle and popup content for the current player. */
import React, { useEffect, useState } from 'react';
import type { MatchPowerupListTeamsResult } from '../../../services/matchPowerupTypes';

export interface ListTeamsPowerupPopupProps {
  listTeamsResult: MatchPowerupListTeamsResult | null;
  selectedPowerupId: string | null;
}

/**
 * Render a toggleable popup for the current player's verified team history.
 */
export function ListTeamsPowerupPopup({ listTeamsResult, selectedPowerupId }: ListTeamsPowerupPopupProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [selectedPowerupId]);

  if (selectedPowerupId !== 'list_teams' && !listTeamsResult) {
    return null;
  }

  const playerDisplayName = listTeamsResult?.currentPlayerDisplayName ?? 'current player';
  const teams = listTeamsResult?.teams ?? [];

  return (
    <section className="list-teams-powerup-popup" data-testid="list-teams-popup-shell">
      <button
        aria-expanded={isOpen}
        className="list-teams-powerup-popup__toggle"
        data-testid="list-teams-popup-toggle"
        onClick={() => {
          setIsOpen((current) => !current);
        }}
        type="button"
      >
        {isOpen ? 'Hide teams' : 'Show teams'}
      </button>

      {isOpen ? (
        <section
          aria-label="List Teams popup"
          className="list-teams-powerup-popup__dialog"
          data-testid="list-teams-popup"
          role="dialog"
        >
          <h3>{`Teams and seasons played by ${playerDisplayName}`}</h3>
          {!listTeamsResult ? (
            <p data-testid="list-teams-popup-empty">
              Activate List Teams to load the current player&apos;s NHL team history.
            </p>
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
      ) : null}
    </section>
  );
}
