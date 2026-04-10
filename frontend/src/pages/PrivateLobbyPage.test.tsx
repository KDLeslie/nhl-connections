/* Purpose: Verify the private-lobby page handles auth gating, retryable connection failures, and host controls. */
import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLobbyEventsClient } from '../services/realtime/lobbyEvents';
import type { InviteableLobbyFriend } from '../types/lobby';
import { PrivateLobbyPage, type PrivateLobbyPageProps } from './PrivateLobbyPage';

vi.mock('../components/lobby-chat/LobbyChatPanel/LobbyChatPanel', () => ({
  LobbyChatPanel({
    lobbyId
  }: {
    lobbyId: string | null;
  }) {
    return (
      <section>
        <h2>Lobby Chat</h2>
        <p data-testid="mock-lobby-chat">{lobbyId ?? 'none'}</p>
      </section>
    );
  }
}));

type CreateLobbyResult = Awaited<ReturnType<NonNullable<PrivateLobbyPageProps['createLobby']>>>;
type ConnectLobbyResult = Awaited<ReturnType<NonNullable<PrivateLobbyPageProps['connectLobby']>>>;
type RegenerateInviteResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['regenerateInvite']>>
>;
type CloseLobbyResult = Awaited<ReturnType<NonNullable<PrivateLobbyPageProps['closeLobby']>>>;
type RemoveParticipantResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['removeParticipant']>>
>;
type LoadInviteFriendsResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['loadInviteFriends']>>
>;
type LoadLobbyStateResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['loadLobbyState']>>
>;
type SendInvitesResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['sendInvites']>>
>;

const STORED_PRIVATE_LOBBY_KEY_PREFIX = 'private-lobby-host-state/v1';

function createLobbySummary() {
  return {
    graceWindowSeconds: 600,
    hostParticipantId: 'participant-host',
    idempotencyWindowSeconds: 30,
    inviteCode: 'INVITE123',
    inviteExpiresAt: '2026-03-16T18:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE123',
    lobbyId: 'LOBBY123',
    participants: [
      {
        joinedAt: '2026-03-15T18:00:00.000Z',
        participantId: 'participant-host',
        playerLabel: 'Host',
        removedAt: null,
        role: 'host' as const
      },
      {
        joinedAt: '2026-03-15T18:01:00.000Z',
        participantId: 'participant-friend',
        playerLabel: 'Friend',
        removedAt: null,
        role: 'invited' as const
      }
    ],
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    },
    status: 'pending' as const,
    visibility: 'private' as const
  };
}

function createConnectedLobby() {
  return {
    connectedAt: '2026-03-15T18:00:05.000Z',
    hostParticipantId: 'participant-host',
    lobbyId: 'LOBBY123',
    participants: createLobbySummary().participants,
    recoverable: true,
    status: 'active' as const
  };
}

function createInviteableFriends(): InviteableLobbyFriend[] {
  return [
    {
      activeInviteStatus: null,
      displayName: 'Online Friend',
      inviteState: 'available' as const,
      lastSeenAt: '2026-03-15T18:00:00.000Z',
      onlineStatus: 'online' as const,
      playerId: 'account-online'
    },
    {
      activeInviteStatus: 'failed',
      displayName: 'Retry Friend',
      inviteState: 'retry_available' as const,
      lastSeenAt: '2026-03-15T17:45:00.000Z',
      onlineStatus: 'offline' as const,
      playerId: 'account-retry'
    }
  ];
}

describe('PrivateLobbyPage', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it('restores a stored host lobby and reconnects automatically after refresh', async () => {
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });

    window.localStorage.setItem(
      `${STORED_PRIVATE_LOBBY_KEY_PREFIX}:session-1`,
      JSON.stringify(createLobbySummary())
    );

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(connectLobby).toHaveBeenCalledWith({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      });
    });

    expect(screen.getByRole('heading', { level: 2, name: /lobby options locked/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });
  });

  it('prompts for a registered session before showing private-lobby creation', () => {
    render(<PrivateLobbyPage sessionContext={null} />);

    expect(screen.getByText(/sign in with a registered account/i)).toBeInTheDocument();
  });

  it('creates a lobby, surfaces a retryable connect failure, retries, regenerates the invite, and removes participants', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'REALTIME_CONNECT_FAILED',
        kind: 'error',
        message: 'Retry without re-creating the lobby.',
        retryAfterSeconds: 60,
        retryable: true
      })
      .mockResolvedValueOnce({
        kind: 'success',
        lobby: createConnectedLobby()
      });
    const regenerateInvite = vi.fn().mockResolvedValue({
      invite: {
        invalidatedPrevious: true,
        inviteCode: 'INVITE456',
        inviteExpiresAt: '2026-03-16T19:00:00.000Z',
        inviteLink: 'https://example.test/lobbies/join/INVITE456',
        lobbyId: 'LOBBY123'
      },
      kind: 'success'
    });
    const removeParticipant = vi.fn().mockResolvedValue({
      kind: 'success'
    });
    const eventClient = createLobbyEventsClient();

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        eventClient={eventClient}
        regenerateInvite={regenerateInvite}
        removeParticipant={removeParticipant}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/retry without re-creating the lobby/i)).toBeInTheDocument();
    });
    expect(screen.getByText('INVITE123')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /lobby chat/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry connection/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { level: 2, name: /lobby chat/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /regenerate invite/i }));
    await waitFor(() => {
      expect(screen.getByText('INVITE456')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /remove friend/i }));
    await waitFor(() => {
      expect(screen.getByText(/removed from the lobby/i)).toBeInTheDocument();
    });
    expect(createLobby).toHaveBeenCalledTimes(1);
    expect(connectLobby).toHaveBeenCalledTimes(2);
    expect(regenerateInvite).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });
    expect(removeParticipant).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      participantId: 'participant-friend',
      sessionId: 'session-1'
    });
  });

  it('auto-joins the match for the host after the lobby starts', async () => {
    const user = userEvent.setup();
    const onJoinMatch = vi.fn();
    const startedLobby = {
      ...createLobbySummary(),
      connectedAt: '2026-03-15T18:00:05.000Z',
      matchStartedAt: '2026-03-15T18:02:00.000Z',
      status: 'active' as const
    };
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const startMatch = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: startedLobby
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        onJoinMatch={onJoinMatch}
        startMatch={startMatch}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^start match$/i }));
    await waitFor(() => {
      expect(screen.getByText(/match started\. sending everyone in the lobby into gameplay\./i)).toBeInTheDocument();
    });

    expect(startMatch).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });
    await waitFor(() => {
      expect(onJoinMatch).toHaveBeenCalledWith('INVITE123');
    });
  });

  it('renders the powerup loadout panel in the lobby before the match starts', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: /powerup loadout/i })).toBeInTheDocument();
    });
    expect(
      screen.getByText('Choose up to 2 powerups for this match. Duplicate picks are allowed.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open powerup loadout/i })).toBeInTheDocument();
  });

  it('shows form validation errors without rendering retry UI when creation fails non-retryably', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      errorCode: 'INVALID_SETTINGS',
      kind: 'error',
      message: 'Pick between 2 and 4 players.',
      retryable: false
    });

    render(
      <PrivateLobbyPage
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Pick between 2 and 4 players.');
    });
    expect(screen.queryByRole('button', { name: /retry connection/i })).not.toBeInTheDocument();
  });

  it('keeps retryable creation failures in the banner without showing a form alert', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      errorCode: 'REALTIME_CONNECT_FAILED',
      kind: 'error',
      message: 'Retry without re-creating the lobby.',
      retryAfterSeconds: 60,
      retryable: true
    });

    render(
      <PrivateLobbyPage
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/retry without re-creating the lobby/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('uses the fallback retry message and ignores realtime events for other lobbies', async () => {
    const user = userEvent.setup();
    const eventClient = createLobbyEventsClient();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      errorCode: 'REALTIME_CONNECT_FAILED',
      kind: 'error',
      retryable: true
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        eventClient={eventClient}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));

    await waitFor(() => {
      expect(screen.getByText(/retry without re-creating the lobby/i)).toBeInTheDocument();
    });

    eventClient.publish({
      lobbyId: 'OTHER123',
      payload: {
        inviteCode: 'SHOULD-NOT-RENDER',
        lobbyId: 'OTHER123'
      },
      type: 'lobby.invite_regenerated'
    });

    expect(screen.getByText('INVITE123')).toBeInTheDocument();
    expect(screen.queryByText('SHOULD-NOT-RENDER')).not.toBeInTheDocument();
  });

  it('surfaces invite regeneration errors after the lobby connects', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const regenerateInvite = vi.fn().mockResolvedValue({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'Only the host may regenerate the invite.',
      retryable: false
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        regenerateInvite={regenerateInvite}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /regenerate invite/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Only the host may regenerate the invite.');
    });
  });

  it('surfaces participant removal errors after the lobby connects', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const removeParticipant = vi.fn().mockResolvedValue({
      errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN',
      kind: 'error',
      message: 'Participants can only be removed before match start.',
      retryable: false
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        removeParticipant={removeParticipant}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /remove friend/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/participants can only be removed before match start\./i)
      ).toBeInTheDocument();
    });
  });

  it('drops late invite and removal success updates after the session resets', async () => {
    const user = userEvent.setup();
    let resolveRegenerate: ((value: RegenerateInviteResult) => void) | undefined;
    let resolveRemove: ((value: RemoveParticipantResult) => void) | undefined;
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const regenerateInvite: NonNullable<PrivateLobbyPageProps['regenerateInvite']> = vi.fn(
      () =>
        new Promise<RegenerateInviteResult>((resolve) => {
          resolveRegenerate = resolve;
        })
    );
    const removeParticipant: NonNullable<PrivateLobbyPageProps['removeParticipant']> = vi.fn(
      () =>
        new Promise<RemoveParticipantResult>((resolve) => {
          resolveRemove = resolve;
        })
    );

    const { rerender } = render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        regenerateInvite={regenerateInvite}
        removeParticipant={removeParticipant}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /regenerate invite/i }));
    rerender(<PrivateLobbyPage sessionContext={null} />);
    resolveRegenerate?.({
      invite: {
        invalidatedPrevious: true,
        inviteCode: 'INVITE456',
        inviteExpiresAt: '2026-03-16T19:00:00.000Z',
        inviteLink: 'https://example.test/lobbies/join/INVITE456',
        lobbyId: 'LOBBY123'
      },
      kind: 'success'
    });
    await waitFor(() => {
      expect(screen.getByText(/signed-in registered players/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('INVITE456')).not.toBeInTheDocument();

    rerender(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        removeParticipant={removeParticipant}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );
    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /remove friend/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /remove friend/i }));
    rerender(<PrivateLobbyPage sessionContext={null} />);
    resolveRemove?.({
      kind: 'success'
    });
    await waitFor(() => {
      expect(screen.getByText(/signed-in registered players/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/no longer in lobby/i)).not.toBeInTheDocument();
  });

  it('drops a late connect success after the session resets', async () => {
    const user = userEvent.setup();
    let resolveConnect: ((value: ConnectLobbyResult) => void) | undefined;
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby: NonNullable<PrivateLobbyPageProps['connectLobby']> = vi.fn(
      () =>
        new Promise<ConnectLobbyResult>((resolve) => {
          resolveConnect = resolve;
        })
    );

    const { rerender } = render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText('INVITE123')).toBeInTheDocument();
    });

    rerender(<PrivateLobbyPage sessionContext={null} />);
    resolveConnect?.({
      kind: 'success',
      lobby: createConnectedLobby()
    });

    await waitFor(() => {
      expect(screen.getByText(/signed-in registered players/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/host connected\. share the invite when ready\./i)).not.toBeInTheDocument();
  });

  it('drops a late create result after the session resets', async () => {
    const user = userEvent.setup();
    let resolveCreate: ((value: CreateLobbyResult) => void) | undefined;
    const createLobby: NonNullable<PrivateLobbyPageProps['createLobby']> = vi.fn(
      () =>
        new Promise<CreateLobbyResult>((resolve) => {
          resolveCreate = resolve;
        })
    );

    const { rerender } = render(
      <PrivateLobbyPage
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    rerender(<PrivateLobbyPage sessionContext={null} />);
    resolveCreate?.({
      kind: 'success',
      lobby: createLobbySummary()
    });

    await waitFor(() => {
      expect(screen.getByText(/signed-in registered players/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('INVITE123')).not.toBeInTheDocument();
  });

  it('loads inviteable friends after the lobby connects and sends selected invites', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadInviteFriends = vi.fn().mockResolvedValue({
      friends: createInviteableFriends(),
      kind: 'success'
    });
    const sendInvites = vi.fn().mockResolvedValue({
      invites: [
        {
          deliveryChannel: 'in_app',
          expiresAt: '2026-03-16T18:00:00.000Z',
          friendId: 'account-online',
          inviteId: 'invite-online',
          status: 'delivered' as const
        },
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          friendId: 'account-retry',
          inviteId: 'invite-retry',
          status: 'pending' as const
        }
      ],
      kind: 'success'
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={loadInviteFriends}
        sendInvites={sendInvites}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /select online friend/i })).toBeInTheDocument();
    });
    expect(loadInviteFriends).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });

    await user.click(screen.getByRole('checkbox', { name: /select online friend/i }));
    await user.click(screen.getByRole('checkbox', { name: /select retry friend/i }));
    await user.click(screen.getByRole('button', { name: /send invites/i }));

    await waitFor(() => {
      expect(screen.getByText(/invite delivered/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/queued until the friend logs back in/i)).toBeInTheDocument();
    expect(sendInvites).toHaveBeenCalledWith({
      friendIds: ['account-online', 'account-retry'],
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });
  });

  it('surfaces invite friend list loading errors after the lobby connects', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadInviteFriends = vi.fn().mockResolvedValue({
      errorCode: 'DELIVERY_FAILED',
      kind: 'error',
      message: 'Friends service is unavailable.',
      retryable: true
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={loadInviteFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Friends service is unavailable.');
    });
  });

  it('surfaces invite send errors after the lobby connects', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadInviteFriends = vi.fn().mockResolvedValue({
      friends: createInviteableFriends(),
      kind: 'success'
    });
    const sendInvites = vi.fn().mockResolvedValue({
      errorCode: 'FRIEND_ALREADY_INVITED',
      kind: 'error',
      message: 'Invite already exists.',
      retryable: false
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={loadInviteFriends}
        sendInvites={sendInvites}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /select online friend/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('checkbox', { name: /select online friend/i }));
    await user.click(screen.getByRole('button', { name: /send invites/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invite already exists.');
    });
  });

  it('keeps existing friend rows when the default invite sender returns no statuses', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadInviteFriends = vi.fn().mockResolvedValue({
      friends: createInviteableFriends(),
      kind: 'success'
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={loadInviteFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /select online friend/i })).toBeInTheDocument();
    });

    const onlineFriendCheckbox = screen.getByRole('checkbox', {
      name: /select online friend/i
    });
    await user.click(onlineFriendCheckbox);
    await user.click(screen.getByRole('button', { name: /send invites/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /send invites/i })).toBeEnabled();
    });
    expect(onlineFriendCheckbox).toBeChecked();
    expect(screen.getByText(/online now\./i)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('maps failed invite send results back into retryable friend state', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadInviteFriends = vi.fn().mockResolvedValue({
      friends: createInviteableFriends(),
      kind: 'success'
    });
    const sendInvites = vi.fn().mockResolvedValue({
      invites: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          friendId: 'account-online',
          inviteId: 'invite-online',
          status: 'failed' as const
        }
      ],
      kind: 'success'
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={loadInviteFriends}
        sendInvites={sendInvites}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /select online friend/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('checkbox', { name: /select online friend/i }));
    await user.click(screen.getByRole('button', { name: /send invites/i }));

    await waitFor(() => {
      expect(screen.getByText(/delivery failed\. retry available/i)).toBeInTheDocument();
    });
  });

  it('drops late invite friend loads and invite-send results after the session resets', async () => {
    const user = userEvent.setup();
    let resolveLoadInviteFriends: ((value: LoadInviteFriendsResult) => void) | undefined;
    let resolveSendInvites: ((value: SendInvitesResult) => void) | undefined;
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadInviteFriends: NonNullable<PrivateLobbyPageProps['loadInviteFriends']> = vi.fn(
      () =>
        new Promise<LoadInviteFriendsResult>((resolve) => {
          resolveLoadInviteFriends = resolve;
        })
    );
    const sendInvites: NonNullable<PrivateLobbyPageProps['sendInvites']> = vi.fn(
      () =>
        new Promise<SendInvitesResult>((resolve) => {
          resolveSendInvites = resolve;
        })
    );

    const { rerender } = render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={loadInviteFriends}
        sendInvites={sendInvites}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/loading friend presence/i)).toBeInTheDocument();
    });
    rerender(<PrivateLobbyPage sessionContext={null} />);
    resolveLoadInviteFriends?.({
      friends: createInviteableFriends(),
      kind: 'success'
    });
    await waitFor(() => {
      expect(screen.getByText(/signed-in registered players/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('checkbox', { name: /select online friend/i })).not.toBeInTheDocument();

    rerender(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadInviteFriends={vi.fn().mockResolvedValue({
          friends: createInviteableFriends(),
          kind: 'success'
        })}
        sendInvites={sendInvites}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /select online friend/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('checkbox', { name: /select online friend/i }));
    await user.click(screen.getByRole('button', { name: /send invites/i }));
    rerender(<PrivateLobbyPage sessionContext={null} />);
    resolveSendInvites?.({
      invites: [
        {
          deliveryChannel: 'in_app',
          expiresAt: '2026-03-16T18:00:00.000Z',
          friendId: 'account-online',
          inviteId: 'invite-online',
          status: 'delivered'
        }
      ],
      kind: 'success'
    });
    await waitFor(() => {
      expect(screen.getByText(/signed-in registered players/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/invite delivered/i)).not.toBeInTheDocument();
  });

  it('polls the latest lobby roster and lets the host stop hosting', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadLobbyState = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        ...createLobbySummary(),
        participants: [
          ...createLobbySummary().participants,
          {
            joinedAt: '2026-03-15T18:02:00.000Z',
            participantId: 'participant-new',
            playerLabel: 'New Friend',
            removedAt: null,
            role: 'invited' as const
          }
        ],
        status: 'active' as const
      }
    });
    const closeLobby = vi.fn().mockResolvedValue({
      kind: 'success'
    });

    render(
      <PrivateLobbyPage
        closeLobby={closeLobby}
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(loadLobbyState).toHaveBeenCalledWith({
        lobbyId: 'LOBBY123',
        participantId: 'participant-host',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      });
    });
    await waitFor(() => {
      expect(
        screen.getByText(
          (_, node) =>
            node?.tagName === 'P' && /players in lobby:\s*3\/4/i.test(node.textContent ?? '')
        )
      ).toBeInTheDocument();
      expect(screen.getByText(/1 open slot remaining\./i)).toBeInTheDocument();
      expect(screen.getByText('New Friend')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /stop hosting/i }));
    expect(closeLobby).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });
    await waitFor(() => {
      expect(screen.getByText(/this private lobby is closed/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('INVITE123')).not.toBeInTheDocument();
  });

  it('shows a full-lobby summary when all private-lobby slots are occupied', async () => {
    const user = userEvent.setup();
    const fullParticipants = [
      ...createLobbySummary().participants,
      {
        joinedAt: '2026-03-15T18:02:00.000Z',
        participantId: 'participant-third',
        playerLabel: 'Third Player',
        removedAt: null,
        role: 'invited' as const
      },
      {
        joinedAt: '2026-03-15T18:03:00.000Z',
        participantId: 'participant-fourth',
        playerLabel: 'Fourth Player',
        removedAt: null,
        role: 'invited' as const
      }
    ];
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        ...createLobbySummary(),
        participants: fullParticipants
      }
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: {
        ...createConnectedLobby(),
        participants: fullParticipants
      }
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/players in lobby: 4\/4/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/lobby is full\./i)).toBeInTheDocument();
    expect(screen.getByText('Fourth Player')).toBeInTheDocument();
  });

  it('keeps the host lobby open when polling returns a recoverable error', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadLobbyState = vi.fn().mockResolvedValue({
      errorCode: 'REALTIME_CONNECT_FAILED',
      kind: 'error',
      message: 'Failed to refresh the private lobby state.',
      retryAfterSeconds: 30,
      retryable: true
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/failed to refresh the private lobby state\./i)
      ).toBeInTheDocument();
    });

    expect(screen.getByText('INVITE123')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^stop hosting$/i })).toBeInTheDocument();
  });

  it('closes the host lobby when polling discovers the lobby is no longer active', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadLobbyState = vi.fn().mockResolvedValue({
      errorCode: 'LOBBY_NOT_FOUND',
      kind: 'error',
      message: 'This lobby no longer exists.',
      retryable: false
    });

    render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(
        screen.getByText(
          /this private lobby is no longer active\. create another one whenever you are ready\./i
        )
      ).toBeInTheDocument();
    });

    expect(screen.queryByText('INVITE123')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^stop hosting$/i })).not.toBeInTheDocument();
  });

  it('drops a late lobby-state refresh after the session resets', async () => {
    const user = userEvent.setup();
    let resolveLoadLobbyState: ((value: LoadLobbyStateResult) => void) | undefined;
    const loadLobbyStateRequest = new Promise<LoadLobbyStateResult>((resolve) => {
      resolveLoadLobbyState = resolve;
    });
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const loadLobbyState = vi.fn().mockImplementation(() => loadLobbyStateRequest);

    const { rerender } = render(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(loadLobbyState).toHaveBeenCalled();
    });

    rerender(
      <PrivateLobbyPage
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={null}
        stateRefreshIntervalMilliseconds={1}
      />
    );
    expect(screen.getByText(/sign in with a registered account/i)).toBeInTheDocument();

    await act(async () => {
      resolveLoadLobbyState?.({
        errorCode: 'LOBBY_EXPIRED',
        kind: 'error',
        message: 'The private lobby expired before the host reconnected.',
        retryable: false
      });
      await loadLobbyStateRequest;
    });

    expect(screen.queryByText(/this private lobby is no longer active/i)).not.toBeInTheDocument();
    expect(screen.getByText(/private lobbies are available to signed-in registered players/i)).toBeInTheDocument();
  });

  it('ignores a late lobby-state success after the host closes the lobby', async () => {
    const user = userEvent.setup();
    let resolveLoadLobbyState: ((value: LoadLobbyStateResult) => void) | undefined;
    let resolveCloseLobby: ((value: CloseLobbyResult) => void) | undefined;
    const loadLobbyStateRequest = new Promise<LoadLobbyStateResult>((resolve) => {
      resolveLoadLobbyState = resolve;
    });
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const closeLobbyRequest = new Promise<CloseLobbyResult>((resolve) => {
      resolveCloseLobby = resolve;
    });
    const closeLobby = vi.fn().mockImplementation(() => closeLobbyRequest);
    const loadLobbyState = vi.fn().mockImplementation(() => loadLobbyStateRequest);

    render(
      <PrivateLobbyPage
        closeLobby={closeLobby}
        connectLobby={connectLobby}
        createLobby={createLobby}
        loadLobbyState={loadLobbyState}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        stateRefreshIntervalMilliseconds={1}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(loadLobbyState).toHaveBeenCalled();
    });

    await user.click(screen.getByRole('button', { name: /stop hosting/i }));

    await act(async () => {
      resolveCloseLobby?.({
        kind: 'success'
      });
      resolveLoadLobbyState?.({
        kind: 'success',
        lobby: {
          ...createLobbySummary(),
          participants: [
            ...createLobbySummary().participants,
            {
              joinedAt: '2026-03-15T18:02:00.000Z',
              participantId: 'participant-late',
              playerLabel: 'Late Joiner',
              removedAt: null,
              role: 'invited' as const
            }
          ],
          status: 'active'
        }
      });
      await closeLobbyRequest;
      await loadLobbyStateRequest;
    });

    expect(screen.getByText(/this private lobby is closed/i)).toBeInTheDocument();
    expect(screen.queryByText('Late Joiner')).not.toBeInTheDocument();
    expect(screen.queryByText('INVITE123')).not.toBeInTheDocument();
  });

  it('keeps the lobby open when stop hosting returns an error', async () => {
    const user = userEvent.setup();
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const closeLobby = vi.fn().mockResolvedValue({
      errorCode: 'LOBBY_FORBIDDEN',
      kind: 'error',
      message: 'Only the host may stop hosting right now.',
      retryAfterSeconds: 30,
      retryable: true
    });

    render(
      <PrivateLobbyPage
        closeLobby={closeLobby}
        connectLobby={connectLobby}
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^stop hosting$/i }));

    expect(closeLobby).toHaveBeenCalledWith({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });
    await waitFor(() => {
      expect(screen.getByText(/only the host may stop hosting right now\./i)).toBeInTheDocument();
    });
    expect(screen.getByText('INVITE123')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^stop hosting$/i })).toBeInTheDocument();
  });

  it('drops a late stop-hosting result after the session resets', async () => {
    const user = userEvent.setup();
    let resolveClose: ((value: CloseLobbyResult) => void) | undefined;
    const createLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createLobbySummary()
    });
    const connectLobby = vi.fn().mockResolvedValue({
      kind: 'success',
      lobby: createConnectedLobby()
    });
    const closeLobby = vi.fn().mockImplementation(
      () =>
        new Promise<CloseLobbyResult>((resolve) => {
          resolveClose = resolve;
        })
    );

    const { rerender } = render(
      <PrivateLobbyPage
        closeLobby={closeLobby}
        connectLobby={connectLobby}
        createLobby={createLobby}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.click(screen.getByRole('button', { name: /create private lobby/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^stop hosting$/i }));
    const closeRequest = closeLobby.mock.results[0]?.value as Promise<CloseLobbyResult>;

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stopping host lobby/i })).toBeDisabled();
    });

    rerender(<PrivateLobbyPage closeLobby={closeLobby} connectLobby={connectLobby} createLobby={createLobby} sessionContext={null} />);
    expect(screen.getByText(/sign in with a registered account/i)).toBeInTheDocument();

    await act(async () => {
      resolveClose?.({
        kind: 'success'
      });
      await closeRequest;
    });

    expect(screen.queryByText(/this private lobby is closed/i)).not.toBeInTheDocument();
    expect(screen.getByText(/private lobbies are available to signed-in registered players/i)).toBeInTheDocument();
  });
});
