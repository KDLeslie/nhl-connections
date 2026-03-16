/* Purpose: Present the current private-lobby lifecycle or recovery status as a compact banner. */
import React from 'react';
import type { PrivateLobbyBannerKind } from '../../types/lobby';

export interface PrivateLobbyStatusBannerProps {
  kind: PrivateLobbyBannerKind;
  message: string;
  retryAfterSeconds?: number;
}

const statusHeadings: Record<PrivateLobbyBannerKind, string> = {
  closed: 'Lobby Closed',
  connected: 'Lobby Ready',
  creating: 'Creating Lobby',
  grace_window: 'Grace Window Active',
  idle: 'Private Lobby',
  invite_regenerated: 'Invite Refreshed',
  needs_auth: 'Registered Host Required',
  participant_removed: 'Participant Removed',
  recoverable_error: 'Connection Retry Available'
};

/**
 * Render a single private-lobby status banner with optional retry timing details.
 */
export function PrivateLobbyStatusBanner({
  kind,
  message,
  retryAfterSeconds
}: PrivateLobbyStatusBannerProps) {
  return (
    <div
      className={`private-lobby-banner private-lobby-banner--${kind}`}
      data-testid="private-lobby-status-banner"
    >
      <strong>{statusHeadings[kind]}</strong>
      <p>{message}</p>
      {typeof retryAfterSeconds === 'number' ? (
        <p>Retry available in {retryAfterSeconds} seconds.</p>
      ) : null}
    </div>
  );
}
