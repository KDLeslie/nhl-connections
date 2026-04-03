/* Purpose: Seed deterministic registered-player and private-lobby state for UC-19 invite tests. */
import { createLobbyParticipant } from '../../src/models/lobby.js';
import {
  seedRegisteredAccount,
  seedSession
} from './auth-fixtures.js';
import { seedFriendship } from './friends-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

/**
 * Create an isolated test harness for lobby-friend invite contract and integration coverage.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createLobbyInviteHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-15T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'invite-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-invite-host'
  });
  const onlineFriendAccount = await seedRegisteredAccount(context, {
    suffix: 'invite-friend-online'
  });
  const onlineFriendSession = seedSession(context, {
    accountId: onlineFriendAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-invite-friend-online'
  });
  const offlineFriendAccount = await seedRegisteredAccount(context, {
    suffix: 'invite-friend-offline'
  });
  const teammateAccount = await seedRegisteredAccount(context, {
    suffix: 'invite-teammate'
  });
  const teammateSession = seedSession(context, {
    accountId: teammateAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-invite-teammate'
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: hostAccount.accountId,
    userIdB: onlineFriendAccount.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: hostAccount.accountId,
    userIdB: offlineFriendAccount.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: hostAccount.accountId,
    userIdB: teammateAccount.accountId
  });

  return {
    app,
    clock,
    context,
    async activateOfflineFriend(sessionId = 'session-invite-friend-offline') {
      const session = seedSession(context, {
        accountId: offlineFriendAccount.accountId,
        createdAt: clock.now().toISOString(),
        sessionId
      });

      return {
        headers: {
          'x-session-id': session.sessionId
        },
        session
      };
    },
    async close() {
      await server.close();
    },
    async createLobby(options = {}) {
      const createdLobby = context.lobby.services.lobbyCreateService.createLobby({
        authenticatedSession: hostSession,
        idempotencyKey: options.idempotencyKey ?? 'uc19-create-lobby',
        settings:
          options.settings ?? {
            maxPlayers: 4,
            powerupSlotsPerPlayer: 2,
            turnTimerSeconds: 45
          }
      });
      const connectedLobby =
        options.connect === false
          ? createdLobby
          : context.lobby.services.lobbyConnectService.connectHost({
              lobbyId: createdLobby.lobbyId,
              sessionAccountId: hostAccount.accountId
            });

      const appendedParticipants = options.additionalParticipants ?? [];
      if (
        appendedParticipants.length === 0 &&
        options.allowLateJoin === undefined &&
        options.matchStartedAt === undefined
      ) {
        return connectedLobby;
      }

      return context.lobby.services.lobbyRepository.updateLobby(
        connectedLobby.lobbyId,
        (currentLobby) => ({
          ...currentLobby,
          allowLateJoin: options.allowLateJoin ?? currentLobby.allowLateJoin,
          matchStartedAt: options.matchStartedAt ?? currentLobby.matchStartedAt,
          participants: currentLobby.participants.concat(appendedParticipants)
        })
      );
    },
    hostAccount,
    hostHeaders: {
      'x-session-id': hostSession.sessionId
    },
    hostSession,
    offlineFriendAccount,
    onlineFriendAccount,
    onlineFriendHeaders: {
      'x-session-id': onlineFriendSession.sessionId
    },
    onlineFriendSession,
    seedLobbyParticipant({
      accountId,
      canInvite = false,
      joinedAt = clock.now().toISOString(),
      participantId = `participant-${Math.random().toString(16).slice(2, 10)}`,
      playerLabel,
      role = 'invited'
    }) {
      return createLobbyParticipant({
        accountId,
        canInvite,
        joinedAt,
        participantId,
        playerLabel: playerLabel ?? accountId,
        role
      });
    },
    teammateAccount,
    teammateHeaders: {
      'x-session-id': teammateSession.sessionId
    },
    teammateSession,
    async addInviteEnabledTeammate(lobbyId) {
      return context.lobby.services.lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        participants: currentLobby.participants.concat(
          createLobbyParticipant({
            accountId: teammateAccount.accountId,
            canInvite: true,
            joinedAt: clock.now().toISOString(),
            participantId: `participant-${lobbyId}-teammate`,
            playerLabel: teammateAccount.username,
            role: 'invited'
          })
        )
      }));
    },
    server
  };
}
