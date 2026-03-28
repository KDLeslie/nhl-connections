/* Purpose: Reuse the multiplayer player summary card for any screen that needs labeled NHL headshots. */
import React from 'react';
import { buildPlayerImageUrl, handlePlayerImageError } from '../../utils/playerHeadshots';

export interface PlayerSummaryCardProps {
  className?: string;
  displayName: string;
  label: string;
  playerId?: string | null;
  subtitle?: string | null;
  testId?: string;
}

export function PlayerSummaryCard({
  className = '',
  displayName,
  label,
  playerId = null,
  subtitle = null,
  testId
}: PlayerSummaryCardProps) {
  const resolvedClassName = ['turn-submission-player-card', className].filter(Boolean).join(' ');

  return (
    <article className={resolvedClassName} data-testid={testId}>
      <div className="turn-submission-player-card__media">
        <img
          alt={`${displayName} headshot`}
          onError={handlePlayerImageError}
          src={buildPlayerImageUrl(playerId)}
        />
      </div>
      <div className="turn-submission-player-card__body">
        <p className="turn-submission-section-label">{label}</p>
        <strong>{displayName}</strong>
        {subtitle ? <span>{subtitle}</span> : null}
      </div>
    </article>
  );
}
