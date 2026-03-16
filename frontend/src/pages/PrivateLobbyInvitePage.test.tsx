/* Purpose: Verify invite-link private-lobby joins prompt for auth and render lobby details after a successful join. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrivateLobbyInvitePage } from './PrivateLobbyInvitePage';

describe('PrivateLobbyInvitePage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('prompts for a session before joining the invited private lobby', () => {
    render(<PrivateLobbyInvitePage inviteCode="INVITE123" sessionContext={null} />);

    expect(screen.getByRole('heading', { name: /private lobby invite/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join private lobby/i })).toBeDisabled();
    expect(screen.getByText(/start a guest session in private lobby mode or sign in/i)).toBeInTheDocument();
  });

  it('auto-joins once a session is available and renders the joined lobby details', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        participants: [
          {
            joinedAt: '2026-03-15T18:00:00.000Z',
            participantId: 'participant-host',
            playerLabel: 'Host',
            removedAt: null,
            role: 'host'
          },
          {
            joinedAt: '2026-03-15T18:00:05.000Z',
            participantId: 'participant-guest',
            playerLabel: 'Guest-join',
            removedAt: null,
            role: 'invited'
          }
        ],
        settings: {
          matchTimerMinutes: 15,
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });

    render(
      <PrivateLobbyInvitePage
        inviteCode="INVITE123"
        joinLobby={joinLobby}
        loadLobbyState={vi.fn().mockResolvedValue({
          kind: 'success',
          lobby: {
            graceWindowSeconds: 600,
            hostParticipantId: 'participant-host',
            idempotencyWindowSeconds: 30,
            inviteCode: 'INVITE123',
            inviteExpiresAt: '2026-03-16T18:00:00.000Z',
            inviteLink: 'http://localhost:5173/lobbies/join/INVITE123',
            lobbyId: 'LOBBY123',
            participants: [
              {
                joinedAt: '2026-03-15T18:00:00.000Z',
                participantId: 'participant-host',
                playerLabel: 'Host',
                removedAt: null,
                role: 'host'
              },
              {
                joinedAt: '2026-03-15T18:00:05.000Z',
                participantId: 'participant-guest',
                playerLabel: 'Guest-join',
                removedAt: null,
                role: 'invited'
              }
            ],
            settings: {
              matchTimerMinutes: 15,
              maxPlayers: 4,
              ruleVariants: ['captains_pick'],
              turnTimerSeconds: 45
            },
            status: 'active',
            visibility: 'private'
          }
        })}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledWith({
        inviteCode: 'INVITE123',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      });
    });
    await waitFor(() => {
      expect(screen.getByText(/joined private lobby LOBBY123/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/players in lobby: 2\/4/i)).toBeInTheDocument();
    expect(screen.getByText(/2 open slots remaining\./i)).toBeInTheDocument();
    expect(screen.getByText(/maximum players: 4/i)).toBeInTheDocument();
    expect(screen.getByText(/captains_pick/i)).toBeInTheDocument();
    expect(screen.getByText('Guest-join')).toBeInTheDocument();
  });

  it('lets the user retry a failed join explicitly', async () => {
    const user = userEvent.setup();
    const joinLobby = vi.fn().mockResolvedValue({
      errorCode: 'INVITE_NOT_FOUND',
      kind: 'error',
      message: 'That invite is no longer valid.',
      retryable: false
    });

    render(
      <PrivateLobbyInvitePage
        inviteCode="INVITE123"
        joinLobby={joinLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(joinLobby).toHaveBeenCalledTimes(1);
    });
    await user.click(screen.getByRole('button', { name: /join private lobby/i }));

    expect(joinLobby).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('alert')).toHaveTextContent('That invite is no longer valid.');
  });

  it('polls roster updates and lets an invited guest leave the lobby', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        participants: [
          {
            joinedAt: '2026-03-15T18:00:00.000Z',
            participantId: 'participant-host',
            playerLabel: 'Host',
            removedAt: null,
            role: 'host'
          }
        ],
        settings: {
          matchTimerMinutes: 15,
          maxPlayers: 4,
          ruleVariants: [],
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const loadLobbyState = vi.fn().mockResolvedValue({
        kind: 'success',
        lobby: {
          graceWindowSeconds: 600,
          hostParticipantId: 'participant-host',
          idempotencyWindowSeconds: 30,
          inviteCode: 'INVITE123',
          inviteExpiresAt: '2026-03-16T18:00:00.000Z',
          inviteLink: 'http://localhost:5173/lobbies/join/INVITE123',
          lobbyId: 'LOBBY123',
          participants: [
            {
              joinedAt: '2026-03-15T18:00:00.000Z',
              participantId: 'participant-host',
              playerLabel: 'Host',
              removedAt: null,
              role: 'host'
            },
            {
              joinedAt: '2026-03-15T18:00:05.000Z',
              participantId: 'participant-guest',
              playerLabel: 'Guest-join',
              removedAt: null,
              role: 'invited'
            }
          ],
          settings: {
            matchTimerMinutes: 15,
            maxPlayers: 4,
            ruleVariants: [],
            turnTimerSeconds: 45
          },
          status: 'active',
          visibility: 'private'
        }
      });
    const leaveLobby = vi.fn().mockResolvedValue({
      kind: 'success'
    });

    render(
      <PrivateLobbyInvitePage
        inviteCode="INVITE123"
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/joined private lobby LOBBY123/i)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(loadLobbyState).toHaveBeenCalledWith({
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      });
    });
    expect(screen.getByText(/players in lobby: 2\/4/i)).toBeInTheDocument();
    expect(screen.getByText('Guest-join')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /leave private lobby/i }));
    expect(leaveLobby).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      participantId: 'participant-guest',
      sessionContext: {
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      }
    });
    await waitFor(() => {
      expect(screen.getByText(/left the private lobby/i)).toBeInTheDocument();
    });
  });

  it('shows a closed-lobby banner when polling discovers the host stopped hosting', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        participantId: 'participant-guest',
        participants: [
          {
            joinedAt: '2026-03-15T18:00:00.000Z',
            participantId: 'participant-host',
            playerLabel: 'Host',
            removedAt: null,
            role: 'host'
          },
          {
            joinedAt: '2026-03-15T18:00:05.000Z',
            participantId: 'participant-guest',
            playerLabel: 'Guest-join',
            removedAt: null,
            role: 'invited'
          }
        ],
        settings: {
          matchTimerMinutes: 15,
          maxPlayers: 4,
          ruleVariants: [],
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const loadLobbyState = vi.fn().mockResolvedValue({
      errorCode: 'LOBBY_EXPIRED',
      kind: 'error',
      message: 'The private lobby expired before the host reconnected.',
      retryable: false
    });

    render(
      <PrivateLobbyInvitePage
        inviteCode="INVITE123"
        joinLobby={joinLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/joined private lobby LOBBY123/i)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(
        screen.getByText(
          /the host closed this private lobby\. ask for a fresh invite if they open a new one\./i
        )
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/lobby details/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
