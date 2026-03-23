/* Purpose: Verify ParticipantList highlights active turns and annotates spectator/disconnected participants. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ParticipantList } from './ParticipantList';

describe('ParticipantList', () => {
  it('renders one active-row On Turn label for the current participant', () => {
    render(
      <ParticipantList
        participants={[
          {
            isCurrentTurn: true,
            participantId: 'participant-1',
            playerLabel: 'Home Submitter',
            role: 'registered_user'
          },
          {
            isCurrentTurn: false,
            participantId: 'participant-2',
            playerLabel: 'Away Opponent',
            role: 'registered_user'
          }
        ]}
      />
    );

    expect(screen.getByTestId('participant-row-participant-1')).toHaveTextContent(/on turn/i);
    expect(screen.getByTestId('participant-row-participant-2')).not.toHaveTextContent(/on turn/i);
  });

  it('renders spectator and disconnected badges when provided by snapshot presence data', () => {
    render(
      <ParticipantList
        participants={[
          {
            connectionStatus: 'disconnected',
            isCurrentTurn: false,
            participantId: 'participant-spectator',
            playerLabel: 'Spectator User',
            role: 'spectator'
          }
        ]}
      />
    );

    const row = screen.getByTestId('participant-row-participant-spectator');
    expect(row).toHaveTextContent(/spectator/i);
    expect(row).toHaveTextContent(/disconnected/i);
  });
});
