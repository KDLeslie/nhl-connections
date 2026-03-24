/* Purpose: Show the current private-lobby invite credentials and expose pre-match regeneration controls. */
import React from 'react';

export interface PrivateLobbyInvitePanelProps {
  errorMessage?: string | null;
  helperMessage?: string | null;
  inviteCode: string;
  inviteExpiresAt: string;
  inviteLink: string;
  isRegenerating?: boolean;
  onRegenerate?: () => void | Promise<void>;
}

/**
 * Render the invite code, invite link, expiration metadata, and regenerate action.
 */
export function PrivateLobbyInvitePanel({
  errorMessage = null,
  helperMessage = null,
  inviteCode,
  inviteExpiresAt,
  inviteLink,
  isRegenerating = false,
  onRegenerate
}: PrivateLobbyInvitePanelProps) {
  return (
    <section className="private-lobby-card">
      <h2>Invite Access</h2>
      <p className="private-lobby-code">{inviteCode}</p>
      <p>
        <a href={inviteLink}>{inviteLink}</a>
      </p>
      <p>Expires: {new Date(inviteExpiresAt).toLocaleString()}</p>
      {helperMessage ? <p>{helperMessage}</p> : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      {onRegenerate ? (
        <button
          disabled={isRegenerating}
          onClick={() => {
            void onRegenerate();
          }}
          type="button"
        >
          {isRegenerating ? 'Regenerating Invite' : 'Regenerate Invite'}
        </button>
      ) : null}
    </section>
  );
}
