/* Purpose: Seed deterministic UC-20 accounts, friendships, and active-match state for spectate invite tests. */
import { createSpectatorSessionRecord } from '../../src/models/SpectatorSession.js';
import { seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { seedFriendship } from './friends-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

const DEFAULT_MATCH_ID = 'match-uc20';
const HOST_PARTICIPANT_ID = 'participant-uc20-host';
const TEAMMATE_PARTICIPANT_ID = 'participant-uc20-teammate';

/**
 * Create an isolated test harness for UC-20 contract and integration coverage.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createSpectateInviteHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-24T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'spectate-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-spectate-host'
  });
  const teammateAccount = await seedRegisteredAccount(context, {
    suffix: 'spectate-teammate'
  });
  const teammateSession = seedSession(context, {
    accountId: teammateAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-spectate-teammate'
  });
  const onlineFriendAccount = await seedRegisteredAccount(context, {
    suffix: 'spectate-friend-online'
  });
  const onlineFriendSession = seedSession(context, {
    accountId: onlineFriendAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-spectate-friend-online'
  });
  const offlineFriendAccount = await seedRegisteredAccount(context, {
    suffix: 'spectate-friend-offline'
  });
  const intruderAccount = await seedRegisteredAccount(context, {
    suffix: 'spectate-intruder'
  });
  const intruderSession = seedSession(context, {
    accountId: intruderAccount.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-spectate-intruder'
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
    async activateOfflineFriend(sessionId = 'session-spectate-friend-offline') {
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
    createMatch(options = {}) {
      return context.validation.services.matchRuntimeService.createMatch({
        activeTurnParticipantId: options.activeTurnParticipantId ?? HOST_PARTICIPANT_ID,
        chainPlayerIds: options.chainPlayerIds ?? ['8478402', '8478403'],
        currentPlayerId: options.currentPlayerId ?? '8478403',
        matchId: options.matchId ?? DEFAULT_MATCH_ID,
        maxSpectators: options.maxSpectators ?? 10,
        participants:
          options.participants ?? [
            {
              accountId: hostAccount.accountId,
              participantId: HOST_PARTICIPANT_ID,
              role: 'registered_user'
            },
            {
              accountId: teammateAccount.accountId,
              participantId: TEAMMATE_PARTICIPANT_ID,
              role: 'registered_user'
            }
          ],
        spectatorModeEnabled: options.spectatorModeEnabled ?? true,
        status: options.status ?? 'active',
        turnId: options.turnId ?? 'turn-1',
        turnSequence: options.turnSequence ?? 1
      });
    },
    hostAccount,
    hostHeaders: {
      'x-session-id': hostSession.sessionId
    },
    hostParticipantId: HOST_PARTICIPANT_ID,
    hostSession,
    intruderAccount,
    intruderHeaders: {
      'x-session-id': intruderSession.sessionId
    },
    intruderSession,
    offlineFriendAccount,
    onlineFriendAccount,
    onlineFriendHeaders: {
      'x-session-id': onlineFriendSession.sessionId
    },
    onlineFriendSession,
    seedActiveSpectator({ matchId = DEFAULT_MATCH_ID, spectatorUserId, synchronizedState = null }) {
      return context.spectate.repositories.spectateInviteRepository.createSpectatorSession(
        createSpectatorSessionRecord({
          connectedAt: clock.now().toISOString(),
          matchId,
          spectatorUserId,
          status: 'active',
          synchronizedAt: clock.now().toISOString(),
          synchronizedState
        })
      );
    },
    server,
    teammateAccount,
    teammateHeaders: {
      'x-session-id': teammateSession.sessionId
    },
    teammateParticipantId: TEAMMATE_PARTICIPANT_ID,
    teammateSession
  };
}
