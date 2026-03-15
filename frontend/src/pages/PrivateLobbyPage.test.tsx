/* Purpose: Verify the private-lobby page handles auth gating, retryable connection failures, and host controls. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createLobbyEventsClient } from '../services/realtime/lobbyEvents';
import { PrivateLobbyPage, type PrivateLobbyPageProps } from './PrivateLobbyPage';

type CreateLobbyResult = Awaited<ReturnType<NonNullable<PrivateLobbyPageProps['createLobby']>>>;
type ConnectLobbyResult = Awaited<ReturnType<NonNullable<PrivateLobbyPageProps['connectLobby']>>>;
type RegenerateInviteResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['regenerateInvite']>>
>;
type RemoveParticipantResult = Awaited<
  ReturnType<NonNullable<PrivateLobbyPageProps['removeParticipant']>>
>;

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
      matchTimerMinutes: 15,
      maxPlayers: 4,
      ruleVariants: [],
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

describe('PrivateLobbyPage', () => {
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

    await user.click(screen.getByRole('button', { name: /retry connection/i }));
    await waitFor(() => {
      expect(screen.getByText(/host connected\. share the invite when ready\./i)).toBeInTheDocument();
    });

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
});
