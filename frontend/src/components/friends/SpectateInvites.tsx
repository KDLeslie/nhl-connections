/* Purpose: Render the current user's actionable spectate-invite inbox with direct watch actions. */
import React from 'react';
import type { ReceivedSpectateInvite } from '../../types/spectate';

export interface SpectateInvitesProps {
  acceptingInviteId?: string | null;
  errorMessage?: string | null;
  invites: ReceivedSpectateInvite[];
  isLoading?: boolean;
  onAccept?: (invite: ReceivedSpectateInvite) => void | Promise<void>;
}

/**
 * Render the incoming spectate invite inbox for the current registered player.
 */
export function SpectateInvites({
  acceptingInviteId = null,
  errorMessage = null,
  invites,
  isLoading = false,
  onAccept
}: SpectateInvitesProps) {
  if (isLoading && invites.length === 0) {
    return (
      <section className="friends-card" data-testid="spectate-invites-loading">
        <h2>Spectate Invites</h2>
        <p>Checking for spectate invites...</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  if (invites.length === 0) {
    return (
      <section className="friends-card" data-testid="spectate-invites-empty">
        <h2>Spectate Invites</h2>
        <p>No live-match spectate invites are waiting right now.</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="friends-card" data-testid="spectate-invites">
      <h2>Spectate Invites</h2>
      <ul className="friend-requests-list">
        {invites.map((invite) => (
          <li className="friend-requests-list__row" key={invite.inviteId}>
            <div>
              <p className="friend-requests-list__name">{invite.senderDisplayName}</p>
              <p>Live match ready to watch in spectator mode.</p>
              <p>Invite expires {new Date(invite.expiresAt).toLocaleString()}</p>
            </div>
            <div className="friend-requests-list__actions">
              <button
                disabled={acceptingInviteId === invite.inviteId}
                onClick={() => {
                  void onAccept?.(invite);
                }}
                type="button"
              >
                {acceptingInviteId === invite.inviteId ? 'Opening...' : 'Watch Live'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
