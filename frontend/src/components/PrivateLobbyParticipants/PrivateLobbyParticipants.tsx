/* Purpose: Show the current lobby roster and host-only participant removal controls for UC-17. */
import React from 'react';
import type { PrivateLobbyParticipant } from '../../types/lobby';

export interface PrivateLobbyParticipantsProps {
  hostParticipantId: string;
  onRemoveParticipant?: (participantId: string) => void | Promise<void>;
  participants: PrivateLobbyParticipant[];
  removingParticipantId?: string | null;
}

/**
 * Render the active and removed participants for a private lobby.
 */
export function PrivateLobbyParticipants({
  hostParticipantId,
  onRemoveParticipant,
  participants,
  removingParticipantId = null
}: PrivateLobbyParticipantsProps) {
  return (
    <section className="private-lobby-card">
      <h2>Participants</h2>
      <ul className="private-lobby-participant-list">
        {participants.map((participant) => {
          const isHost = participant.participantId === hostParticipantId || participant.role === 'host';
          const isRemoved = Boolean(participant.removedAt);

          return (
            <li className="private-lobby-participant-row" key={participant.participantId}>
              <div>
                <strong>{participant.playerLabel}</strong>
                <p>{isHost ? 'Party leader' : 'Invited participant'}</p>
                {isRemoved ? <p>No longer in lobby</p> : null}
              </div>
              {onRemoveParticipant && !isHost && !isRemoved ? (
                <button
                  disabled={removingParticipantId === participant.participantId}
                  onClick={() => {
                    void onRemoveParticipant(participant.participantId);
                  }}
                  type="button"
                >
                  {removingParticipantId === participant.participantId
                    ? `Removing ${participant.playerLabel}`
                    : `Remove ${participant.playerLabel}`}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
