/* Purpose: React port of the personal TeamConnections component for compact link rows. */
import React from 'react';
import { DEFAULT_TEAM_LOGO_URL } from './teamLogo';

export interface TeamConnectionsProps {
  isPrimaryRecord?: boolean;
  numStrikes?: number;
  teamLogoURL?: string;
  teamName: string;
}

/**
 * Render one compact team connection row (link icon, team-season label, and logo).
 */
export function TeamConnections({
  isPrimaryRecord = false,
  numStrikes = 0,
  teamLogoURL = DEFAULT_TEAM_LOGO_URL,
  teamName
}: TeamConnectionsProps) {
  const clampedStrikes = Math.max(0, Math.min(3, Math.trunc(numStrikes)));
  const strikeCount = clampedStrikes;
  const nonStrikeCount = Math.max(0, 3 - clampedStrikes);

  return (
    <div
      className={`team-connections-container ${
        isPrimaryRecord
          ? 'team-connections-container--primary'
          : 'team-connections-container--secondary'
      }`}
      data-testid="chain-entry-connection-item"
    >
      <div aria-hidden={true} className="link-icon">
        🔗
      </div>
      <div className="team-name">{teamName}</div>
      <div className="team-logo">
        <img
          alt={`${teamName} logo`}
          className="team-logo-img"
          onError={(event) => {
            event.currentTarget.src = DEFAULT_TEAM_LOGO_URL;
          }}
          src={teamLogoURL}
        />
      </div>
      <div className="strikes">
        <div className="strikes-icons">
          {Array.from({ length: strikeCount }, (_, index) => (
            <span aria-hidden={true} className="strike-icon" key={`strike-${index}`}>
              ✕
            </span>
          ))}
          {Array.from({ length: nonStrikeCount }, (_, index) => (
            <span aria-hidden={true} className="no-strike-icon" key={`no-strike-${index}`}>
              ✕
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
