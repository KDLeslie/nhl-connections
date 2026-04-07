/* Purpose: Seed deterministic UC-21 friends data, sessions, and realtime state for backend tests. */
import { createFriendsStreamId } from '../../src/realtime/friendsEvents.js';
import { seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { seedFriendRequest, seedFriendship } from './friends-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

/**
 * Create an isolated harness for UC-21 friends contract and integration tests.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} [options]
 */
export async function createFriendsHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-15T20:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);

  const requester = await seedRegisteredAccount(context, {
    suffix: 'friends-requester'
  });
  const requesterSession = seedSession(context, {
    accountId: requester.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-friends-requester'
  });
  const recipient = await seedRegisteredAccount(context, {
    suffix: 'friends-recipient'
  });
  const recipientSession = seedSession(context, {
    accountId: recipient.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-friends-recipient'
  });
  const onlineFriend = await seedRegisteredAccount(context, {
    suffix: 'friends-online'
  });
  seedSession(context, {
    accountId: onlineFriend.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-friends-online'
  });
  const offlineFriend = await seedRegisteredAccount(context, {
    suffix: 'friends-offline'
  });
  const searchCandidate = await seedRegisteredAccount(context, {
    suffix: 'friends-search-candidate'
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
    app,
    clock,
    async close() {
      await server.close();
    },
    context,
    listNotifications(userId) {
      return context.friends.notifications.friendRequestNotifier.listNotifications(userId);
    },
    listPublishedEvents(userId) {
      return context.friends.realtime.friendsEventsPublisher.listPublishedEvents(
        createFriendsStreamId({
          userId
        })
      );
    },
    offlineFriend,
    recipient,
    recipientHeaders: {
      'x-session-id': recipientSession.sessionId
    },
    recipientSession,
    requester,
    requesterHeaders: {
      'x-session-id': requesterSession.sessionId
    },
    requesterSession,
    searchCandidate,
    seedFriendRequest(optionsForRequest) {
      return seedFriendRequest(context, optionsForRequest);
    },
    seedFriendship(optionsForFriendship) {
      return seedFriendship(context, optionsForFriendship);
    },
    server,
    onlineFriend
  };
}
