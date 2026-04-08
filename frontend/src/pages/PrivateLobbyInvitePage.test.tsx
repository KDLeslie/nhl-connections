/* Purpose: Verify invite-link private-lobby joins prompt for auth and render lobby details after a successful join. */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrivateLobbyInvitePage } from './PrivateLobbyInvitePage';

vi.mock('../components/lobby-chat/LobbyChatPanel/LobbyChatPanel', () => ({
  LobbyChatPanel({
    lobbyId
  }: {
    lobbyId: string | null;
  }) {
    return (
      <section>
        <h2>Lobby Chat</h2>
        <p data-testid="mock-invite-lobby-chat">{lobbyId ?? 'none'}</p>
      </section>
    );
  }
}));

type PrivateLobbyInvitePageProps = React.ComponentProps<typeof PrivateLobbyInvitePage>;
type InviteCloseResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyInvitePageProps['closeLobby']>>
>;
type InviteLeaveResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyInvitePageProps['leaveLobby']>>
>;
type InviteLoadLobbyStateResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyInvitePageProps['loadLobbyState']>>
>;

describe('PrivateLobbyInvitePage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('prompts for a session before joining the invited private lobby', () => {
    render(<PrivateLobbyInvitePage inviteCode="INVITE123" sessionContext={null} />);

    expect(screen.getByRole('heading', { name: /private lobby invite/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join private lobby/i })).toBeDisabled();
    expect(screen.getByText(/preparing to join.*guest session will be started automatically/i)).toBeInTheDocument();
  });

  it('auto-joins once a session is available and renders joined lobby details before match start', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        matchStartedAt: null,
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
              maxPlayers: 4,
              powerupSlotsPerPlayer: 2,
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
    expect(screen.getByText(/powerup slots per player: 2/i)).toBeInTheDocument();
    expect(screen.getByText('Guest-join')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /lobby chat/i })).toBeInTheDocument();
  });

  it('hides lobby options for non-host participants once the match has started', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        matchStartedAt: '2026-03-15T18:02:00.000Z',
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/joined private lobby LOBBY123/i)).toBeInTheDocument();
    });

    expect(
      screen.getByText(/only the host can view and manage lobby options during an active match\./i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/lobby details/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: /powerup loadout/i })).not.toBeInTheDocument();
    expect(screen.getByText('Guest-join')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /lobby chat/i })).toBeInTheDocument();
  });

  it('shows a recoverable error when the resolved lobby invite code mismatches the requested invite code', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        inviteCode: 'OTHER999',
        lobbyId: 'LOBBY123',
        matchStartedAt: null,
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
      expect(
        screen.getAllByText(/this invite appears to resolve to a different lobby/i).length
      ).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/lobby details/i)).not.toBeInTheDocument();
  });

  it('auto-joins the match from the joined invite lobby view after host start', async () => {
    const onJoinMatch = vi.fn();
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        matchStartedAt: '2026-03-15T18:02:00.000Z',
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
        onJoinMatch={onJoinMatch}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/joined private lobby LOBBY123/i)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(onJoinMatch).toHaveBeenCalledWith('INVITE123');
    });
  });

  it('renders the powerup loadout panel in the invite lobby while waiting for host start', async () => {
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        matchStartedAt: null,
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: /powerup loadout/i })).toBeInTheDocument();
    });
    expect(
      screen.getByText('Choose up to 2 powerups for this match. Duplicate picks are allowed.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open powerup loadout/i })).toBeInTheDocument();
  });

  it('renders host controls for a host-owned invite session and closes the lobby', async () => {
    const user = userEvent.setup();
    let resolveClose: ((value: InviteCloseResult) => void) | undefined;
    const joinLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        connectedAt: '2026-03-15T18:00:05.000Z',
        hostParticipantId: 'participant-host',
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
          }
        ],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const closeLobby = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveClose = resolve;
        })
    );

    render(
      <PrivateLobbyInvitePage
        closeLobby={closeLobby}
        inviteCode="INVITE123"
        joinLobby={joinLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/joined private lobby LOBBY123/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/you are hosting this private lobby\./i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^stop hosting$/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^stop hosting$/i }));

    expect(closeLobby).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stopping host lobby/i })).toBeDisabled();
    });

    resolveClose?.({
      kind: 'success'
    });

    await waitFor(() => {
      expect(
        screen.getByText(/you closed this private lobby\. invite links for it are no longer active\./i)
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/lobby details/i)).not.toBeInTheDocument();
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
    await waitFor(() => {
      expect(screen.getByTestId('private-lobby-status-banner')).toHaveTextContent(
        'That invite is no longer valid.'
      );
    });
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
            maxPlayers: 4,
            powerupSlotsPerPlayer: 2,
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
    await waitFor(() => {
      expect(screen.getByText(/players in lobby: 2\/4/i)).toBeInTheDocument();
      expect(screen.getByText('Guest-join')).toBeInTheDocument();
    });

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

  it('ignores expired lobby snapshots returned during polling and keeps the current invite view', async () => {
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
            joinedAt: '2026-03-15T18:02:00.000Z',
            participantId: 'participant-late',
            playerLabel: 'Late Friend',
            removedAt: null,
            role: 'invited'
          }
        ],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 60
        },
        status: 'expired',
        visibility: 'private'
      }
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
      expect(loadLobbyState).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByText(/players in lobby: 2\/4/i)).toBeInTheDocument();
      expect(screen.getByText(/status: active/i)).toBeInTheDocument();
      expect(screen.queryByText('Late Friend')).not.toBeInTheDocument();
      expect(screen.queryByText(/late_rules/i)).not.toBeInTheDocument();
    });
  });

  it('keeps the joined lobby visible when polling returns a recoverable refresh error', async () => {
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const loadLobbyState = vi.fn().mockResolvedValue({
      errorCode: 'REALTIME_CONNECT_FAILED',
      kind: 'error',
      message: 'Refresh the private lobby again shortly.',
      retryAfterSeconds: 12,
      retryable: true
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
      expect(screen.getByText(/refresh the private lobby again shortly\./i)).toBeInTheDocument();
    });
    expect(screen.getByText(/lobby details/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /leave private lobby/i })).toBeInTheDocument();
  });

  it('shows that only one invite slot remains when the lobby is nearly full', async () => {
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
          },
          {
            joinedAt: '2026-03-15T18:00:10.000Z',
            participantId: 'participant-third',
            playerLabel: 'Third Player',
            removedAt: null,
            role: 'invited'
          }
        ],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/players in lobby: 3\/4/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/1 open slot remaining\./i)).toBeInTheDocument();
    expect(screen.getByText('Third Player')).toBeInTheDocument();
  });

  it('shows a full-lobby summary when the invite lobby has no open slots left', async () => {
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
          },
          {
            joinedAt: '2026-03-15T18:00:10.000Z',
            participantId: 'participant-third',
            playerLabel: 'Third Player',
            removedAt: null,
            role: 'invited'
          },
          {
            joinedAt: '2026-03-15T18:00:15.000Z',
            participantId: 'participant-fourth',
            playerLabel: 'Fourth Player',
            removedAt: null,
            role: 'invited'
          }
        ],
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/players in lobby: 4\/4/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/lobby is full\./i)).toBeInTheDocument();
    expect(screen.getByText('Fourth Player')).toBeInTheDocument();
  });

  it('keeps the invite lobby open and surfaces leave errors', async () => {
    const user = userEvent.setup();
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const leaveLobby = vi.fn().mockResolvedValue({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'You can no longer leave this private lobby right now.',
      retryAfterSeconds: 15,
      retryable: true
    });

    render(
      <PrivateLobbyInvitePage
        inviteCode="INVITE123"
        joinLobby={joinLobby}
        leaveLobby={leaveLobby}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /leave private lobby/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /leave private lobby/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'You can no longer leave this private lobby right now.'
      );
    });
    expect(screen.getByText(/you joined as an invited participant\./i)).toBeInTheDocument();
  });

  it('drops a stale lobby refresh that resolves after the player leaves', async () => {
    const user = userEvent.setup();
    let resolveLoadLobbyState: ((value: InviteLoadLobbyStateResult) => void) | undefined;
    let resolveLeave: ((value: InviteLeaveResult) => void) | undefined;
    const loadLobbyStateRequest = new Promise<InviteLoadLobbyStateResult>((resolve) => {
      resolveLoadLobbyState = resolve;
    });
    const leaveLobbyRequest = new Promise<InviteLeaveResult>((resolve) => {
      resolveLeave = resolve;
    });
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const leaveLobby = vi.fn().mockImplementation(() => leaveLobbyRequest);
    const loadLobbyState = vi.fn().mockImplementation(() => loadLobbyStateRequest);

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
      expect(loadLobbyState).toHaveBeenCalled();
    });

    await user.click(screen.getByRole('button', { name: /leave private lobby/i }));

    await act(async () => {
      resolveLeave?.({
        kind: 'success'
      });
      resolveLoadLobbyState?.({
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
              joinedAt: '2026-03-15T18:03:00.000Z',
              participantId: 'participant-late',
              playerLabel: 'Late Friend',
              removedAt: null,
              role: 'invited'
            }
          ],
          settings: {
            maxPlayers: 4,
            powerupSlotsPerPlayer: 2,
            turnTimerSeconds: 45
          },
          status: 'active',
          visibility: 'private'
        }
      });
      await Promise.all([leaveLobbyRequest, loadLobbyStateRequest]);
    });

    expect(screen.getByText(/left the private lobby/i)).toBeInTheDocument();
    expect(screen.queryByText('Late Friend')).not.toBeInTheDocument();
    expect(screen.queryByText(/lobby details/i)).not.toBeInTheDocument();
  });

  it('drops a late lobby refresh after the invite page unmounts', async () => {
    let resolveLoadLobbyState: ((value: InviteLoadLobbyStateResult) => void) | undefined;
    const loadLobbyStateRequest = new Promise<InviteLoadLobbyStateResult>((resolve) => {
      resolveLoadLobbyState = resolve;
    });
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        },
        status: 'active',
        visibility: 'private'
      }
    });
    const loadLobbyState = vi.fn().mockImplementation(() => loadLobbyStateRequest);

    const { unmount } = render(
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
      expect(loadLobbyState).toHaveBeenCalled();
    });

    unmount();

    await act(async () => {
      resolveLoadLobbyState?.({
        errorCode: 'REALTIME_CONNECT_FAILED',
        kind: 'error',
        message: 'This late refresh should be ignored.',
        retryAfterSeconds: 10,
        retryable: true
      });
      await loadLobbyStateRequest;
    });

    expect(screen.queryByRole('heading', { name: /private lobby invite/i })).not.toBeInTheDocument();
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
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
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
