/* Purpose: Render UC-08 participant rows with active-turn highlight and spectator/disconnect badges. */
import React from 'react';
import type { TurnIndicatorParticipant } from '../../types/turnIndicator';
import { TURN_INDICATOR_MESSAGES } from '../TurnIndicator/messages';

export interface ParticipantListProps {
  participants: TurnIndicatorParticipant[];
}

/**
 * Render the participant list for current-turn highlighting.
 */
export function ParticipantList({ participants }: ParticipantListProps) {
  return (
    <section data-testid="participant-list">
      <h3>Participants</h3>
      <ul>
        {participants.map((participant) => (
          <li
            className={
              participant.isCurrentTurn
                ? 'participant-list__row participant-list__row--active'
                : 'participant-list__row'
            }
            data-testid={'participant-row-' + participant.participantId}
            key={participant.participantId}
          >
            <span>{participant.playerLabel}</span>
            {participant.isCurrentTurn ? <strong>{TURN_INDICATOR_MESSAGES.onTurn}</strong> : null}
            {participant.role === 'spectator' ? <small>Spectator</small> : null}
            {participant.connectionStatus === 'disconnected' ? <small>Disconnected</small> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
