/* Purpose: React port of the personal TeamConnectionBundle component for stacked connection rows. */
import React from 'react';
import { TeamConnections } from './TeamConnections';

export interface TeamConnection {
  numStrikes?: number;
  seasonLabel?: string | null;
  sortTeamName?: string;
  teamLogoURL?: string;
  teamName: string;
}

export interface TeamConnectionBundleProps {
  teamConnections: TeamConnection[];
}

/**
 * Render a vertically stacked bundle of compact team connection rows.
 */
export function TeamConnectionBundle({
  teamConnections
}: TeamConnectionBundleProps) {
  return (
    <div className="team-connections-bundle-container" data-testid="chain-entry-connection-bundle">
      {teamConnections.map((connection, index) => (
        <TeamConnections
          isPrimaryRecord={index === 0}
          key={`${connection.teamName}-${connection.teamLogoURL ?? 'no-logo'}-${index}`}
          numStrikes={connection.numStrikes}
          teamLogoURL={connection.teamLogoURL}
          teamName={connection.teamName}
        />
      ))}
    </div>
  );
}
