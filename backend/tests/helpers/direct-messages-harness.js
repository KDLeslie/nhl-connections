/* Purpose: Seed deterministic UC-24 direct-message actors, friendships, and realtime helpers for backend tests. */
import { seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { seedFriendship } from './friends-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

/**
 * Create the UC-24 direct-message harness.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createDirectMessagesHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-16T20:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);

  const requester = await seedRegisteredAccount(context, {
    suffix: 'dm-requester'
  });
  const requesterSession = seedSession(context, {
    accountId: requester.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-dm-requester'
  });
  const onlineFriend = await seedRegisteredAccount(context, {
    suffix: 'dm-online-friend'
  });
  const onlineFriendSession = seedSession(context, {
    accountId: onlineFriend.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-dm-online-friend'
  });
  const offlineFriend = await seedRegisteredAccount(context, {
    suffix: 'dm-offline-friend'
  });
  const nonFriend = await seedRegisteredAccount(context, {
    suffix: 'dm-non-friend'
  });
  const admin = await seedRegisteredAccount(context, {
    role: 'admin',
    suffix: 'dm-admin'
  });
  const adminSession = seedSession(context, {
    accountId: admin.accountId,
    createdAt: clock.now().toISOString(),
    role: 'admin',
    sessionId: 'session-dm-admin'
  });

  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: requester.accountId,
    userIdB: onlineFriend.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: requester.accountId,
    userIdB: offlineFriend.accountId
  });

  return {
    admin,
    adminHeaders: {
      'x-session-id': adminSession.sessionId
    },
    adminSession,
    app,
    clock,
    async close() {
      await server.close();
    },
    connectOfflineFriend(sessionId = 'session-dm-offline-friend') {
      return seedSession(context, {
        accountId: offlineFriend.accountId,
        createdAt: clock.now().toISOString(),
        sessionId
      });
    },
    context,
    nonFriend,
    offlineFriend,
    onlineFriend,
    onlineFriendHeaders: {
      'x-session-id': onlineFriendSession.sessionId
    },
    onlineFriendSession,
    requester,
    requesterHeaders: {
      'x-session-id': requesterSession.sessionId
    },
    requesterSession,
    server,
    threadFor(friendId) {
      return context.models.directMessageRepository.findThreadByParticipants({
        participantAId: requester.accountId,
        participantBId: friendId
      });
    }
  };
}
