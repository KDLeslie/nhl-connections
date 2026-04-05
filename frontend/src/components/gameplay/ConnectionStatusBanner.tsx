/* Purpose: Render UC-46 opponent disconnect/reconnect status messaging in match view. */
import React from 'react';

export interface ConnectionStatusBannerProps {
  occurredAt?: string | null;
  opponentId: string;
  statusText?: string | null;
  statusType?: 'opponent_disconnected' | 'opponent_reconnected' | null;
}

export function ConnectionStatusBanner({
  occurredAt,
  opponentId,
  statusText,
  statusType
}: ConnectionStatusBannerProps) {
  if (!statusType) {
    return null;
  }

  const fallbackText =
    statusType === 'opponent_disconnected'
      ? `Opponent ${opponentId} disconnected.`
      : `Opponent ${opponentId} reconnected.`;

  return (
    <section aria-live="polite" data-testid="connection-status-banner">
      <p>{statusText ?? fallbackText}</p>
      <p>Opponent: {opponentId}</p>
      <p>Status: {statusType === 'opponent_disconnected' ? 'Disconnected' : 'Reconnected'}</p>
      {occurredAt ? <p>Updated: {occurredAt}</p> : null}
    </section>
  );
}
