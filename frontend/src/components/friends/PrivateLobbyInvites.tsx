/* Purpose: Render the registered player's actionable private-lobby invite inbox with join and spectator-open actions. */
import React from 'react';
import { lobbyInviteConfig } from '../../config/inviteConfig';
import type { ReceivedLobbyInvite } from '../../types/lobby';

export interface PrivateLobbyInvitesProps {
  acceptingInviteId?: string | null;
  errorMessage?: string | null;
  invites: ReceivedLobbyInvite[];
  isLoading?: boolean;
  onAccept?: (invite: ReceivedLobbyInvite) => void | Promise<void>;
}

function hasActiveReservation(invite: ReceivedLobbyInvite) {
  return (
    typeof invite.reservationExpiresAt === 'string' &&
    new Date(invite.reservationExpiresAt).getTime() > Date.now()
  );
}

function getActiveReservationExpiryLabel(invite: ReceivedLobbyInvite) {
  if (!hasActiveReservation(invite) || typeof invite.reservationExpiresAt !== 'string') {
    return null;
  }

  return new Date(invite.reservationExpiresAt).toLocaleString();
}

function getInviteStatusCopy(invite: ReceivedLobbyInvite) {
  if (invite.opensAsSpectator) {
    if (invite.status === 'accepted') {
      return 'Already connected in read-only spectator mode.';
    }

    return 'This match is already live. Opening this invite will watch as a spectator instead of taking a player slot.';
  }

  if (invite.status === 'accepted') {
    const reservationExpiryLabel = getActiveReservationExpiryLabel(invite);

    return reservationExpiryLabel
      ? `Reservation held until ${reservationExpiryLabel}.`
      : 'Reservation expired. Accept again to retry joining.';
  }

  if (invite.status === 'pending') {
    return 'Queued while you were away and ready to open now.';
  }

  return 'Ready to join this private lobby.';
}

function getActionLabel(invite: ReceivedLobbyInvite) {
  if (invite.opensAsSpectator) {
    return invite.status === 'accepted' ? 'Resume Spectating' : 'Watch Live';
  }

  if (invite.status === 'accepted' && hasActiveReservation(invite)) {
    return 'Retry Join';
  }

  return 'Accept & Join';
}

/**
 * Render the incoming private-lobby invite inbox for the current registered player.
 */
export function PrivateLobbyInvites({
  acceptingInviteId = null,
  errorMessage = null,
  invites,
  isLoading = false,
  onAccept
}: PrivateLobbyInvitesProps) {
  if (isLoading && invites.length === 0) {
    return (
      <section className="friends-card" data-testid="private-lobby-invites-loading">
        <h2>Private Lobby Invites</h2>
        <p>{lobbyInviteConfig.incomingLoadingCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  if (invites.length === 0) {
    return (
      <section className="friends-card" data-testid="private-lobby-invites-empty">
        <h2>Private Lobby Invites</h2>
        <p>{lobbyInviteConfig.incomingEmptyStateCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="friends-card" data-testid="private-lobby-invites">
      <h2>Private Lobby Invites</h2>
      <ul className="friend-requests-list">
        {invites.map((invite) => (
          <li className="friend-requests-list__row" key={invite.inviteId}>
            <div>
              <p className="friend-requests-list__name">{invite.inviterDisplayName}</p>
              <p>{getInviteStatusCopy(invite)}</p>
              <p>Invite expires {new Date(invite.expiresAt).toLocaleString()}</p>
              {invite.message ? (
                <p className="private-lobby-invites__message">Message: {invite.message}</p>
              ) : null}
            </div>
            <div className="friend-requests-list__actions">
              <button
                disabled={acceptingInviteId === invite.inviteId}
                onClick={() => {
                  void onAccept?.(invite);
                }}
                type="button"
              >
                {acceptingInviteId === invite.inviteId ? 'Opening...' : getActionLabel(invite)}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
