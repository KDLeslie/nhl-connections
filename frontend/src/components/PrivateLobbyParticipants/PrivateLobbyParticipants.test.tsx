/* Purpose: Verify the participants list highlights the host and exposes removal controls for invitees. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrivateLobbyParticipants } from './PrivateLobbyParticipants';

describe('PrivateLobbyParticipants', () => {
  it('renders active and removed participants and only allows removing invitees', async () => {
    const user = userEvent.setup();
    const onRemoveParticipant = vi.fn();

    render(
      <PrivateLobbyParticipants
        hostParticipantId="participant-host"
        onRemoveParticipant={onRemoveParticipant}
        participants={[
          {
            joinedAt: '2026-03-15T18:00:00.000Z',
            participantId: 'participant-host',
            playerLabel: 'Host',
            removedAt: null,
            role: 'host'
          },
          {
            joinedAt: '2026-03-15T18:01:00.000Z',
            participantId: 'participant-friend',
            playerLabel: 'Friend',
            removedAt: null,
            role: 'invited'
          },
          {
            joinedAt: '2026-03-15T18:02:00.000Z',
            participantId: 'participant-removed',
            playerLabel: 'Removed Friend',
            removedAt: '2026-03-15T18:03:00.000Z',
            role: 'invited'
          }
        ]}
      />
    );

    expect(screen.getByText(/host/i)).toBeInTheDocument();
    expect(screen.getByText(/removed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /remove host/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /remove friend/i }));
    expect(onRemoveParticipant).toHaveBeenCalledWith('participant-friend');
    expect(screen.queryByRole('button', { name: /remove removed friend/i })).not.toBeInTheDocument();
  });
});
