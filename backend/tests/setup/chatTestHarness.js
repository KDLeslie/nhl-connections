/* Purpose: Seed deterministic lobby chat state, sessions, and helper flows for UC-23 backend tests. */
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { startTestServer } from '../helpers/http.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

/**
 * Create the UC-23 lobby-chat harness.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createLobbyChatHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-16T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'lobby-chat-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'session-lobby-chat-host'
  });
  const registeredAccount = await seedRegisteredAccount(context, {
    suffix: 'lobby-chat-registered'
  });
  const registeredSession = seedSession(context, {
    accountId: registeredAccount.accountId,
    sessionId: 'session-lobby-chat-registered'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-lobby-chat'
  });

  function buildGuestPlayer() {
    return {
      displayName:
        guestSession.playerState?.displayAlias ??
        `Guest-${guestSession.guestSessionId.slice(-6)}`,
      guestSessionId: guestSession.guestSessionId,
      playerId: `guest:${guestSession.guestSessionId}`,
      role: 'guest_user'
    };
  }

  function buildRegisteredPlayer() {
    return {
      accountId: registeredAccount.accountId,
      displayName: registeredAccount.accountId,
      playerId: `account:${registeredAccount.accountId}`,
      role: 'registered_user',
      sessionId: registeredSession.sessionId
    };
  }

  function createLobby({
    connectHost = true,
    settings = {
      maxPlayers: 4
    }
  } = {}) {
    const lobby = context.lobby.services.lobbyCreateService.createLobby({
      authenticatedSession: hostSession,
      idempotencyKey: `uc23-${clock.now().getTime()}`,
      settings
    });

    if (connectHost) {
      context.lobby.services.lobbyConnectService.connectHost({
        lobbyId: lobby.lobbyId,
        sessionAccountId: hostAccount.accountId
      });
    }

    return context.lobby.services.lobbyRepository.getLobby(lobby.lobbyId);
  }

  function joinAsGuest(lobbyId) {
    const lobby = context.lobby.services.lobbyRepository.getLobby(lobbyId);
    return context.lobby.services.privateLobbyJoinService.joinLobby({
      inviteCode: lobby.inviteCode,
      player: buildGuestPlayer()
    });
  }

  function joinAsRegistered(lobbyId) {
    const lobby = context.lobby.services.lobbyRepository.getLobby(lobbyId);
    return context.lobby.services.privateLobbyJoinService.joinLobby({
      inviteCode: lobby.inviteCode,
      player: buildRegisteredPlayer()
    });
  }

  function markMatchStarted(lobbyId, startedAt = clock.now().toISOString()) {
    return context.lobby.services.lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
      ...currentLobby,
      matchStartedAt: startedAt
    }));
  }

  function setPermission({ lobbyId, participantId, permission, role }) {
    return context.lobby.services.chatPolicyService.setParticipationPermission({
      lobbyId,
      participantId,
      permission,
      role
    });
  }

  return {
    app,
    clock,
    context,
    createLobby,
    guestHeaders: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': 'guest_user'
    },
    guestSession,
    hostAccount,
    hostHeaders: {
      'x-session-id': hostSession.sessionId
    },
    hostSession,
    joinAsGuest,
    joinAsRegistered,
    markMatchStarted,
    registeredAccount,
    registeredHeaders: {
      'x-session-id': registeredSession.sessionId
    },
    registeredSession,
    setPermission,
    async close() {
      await server.close();
    },
    server
  };
}
