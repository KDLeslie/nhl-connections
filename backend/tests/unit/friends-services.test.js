/* Purpose: Cover UC-21 friends models, repositories, utilities, and direct service edge paths. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFriendsApiError } from '../../src/api/errors/friendsErrors.js';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import {
  createFriendPresenceSummary
} from '../../src/models/FriendPresence.js';
import {
  createFriendRequest,
  FRIEND_REQUEST_STATUS,
  isFriendRequestExpired
} from '../../src/models/FriendRequest.js';
import {
  createFriendship,
  normalizeFriendPair
} from '../../src/models/Friendship.js';
import { createPlayerAccountModel } from '../../src/models/player-account.js';
import { createFriendRequestNotifier } from '../../src/notifications/friendRequestNotifier.js';
import {
  createFriendsEventsPublisher,
  createFriendsStreamId,
  publishFriendsEvent
} from '../../src/realtime/friendsEvents.js';
import { createFriendPresenceService } from '../../src/services/friendPresenceService.js';
import { createFriendRequestExpiryWorker } from '../../src/services/friends/friendRequestExpiryWorker.js';
import { createFriendRequestRepository } from '../../src/services/friends/friendRequestRepository.js';
import { createFriendRequestResponseService } from '../../src/services/friends/friendRequestResponseService.js';
import { createFriendSearchService } from '../../src/services/friends/friendSearchService.js';
import { createFriendshipRepository } from '../../src/services/friends/friendshipRepository.js';
import { createFriendsIdempotencyService } from '../../src/services/friends/friendsIdempotencyService.js';
import { createFriendsLimitPolicy } from '../../src/services/friends/friendsLimitPolicy.js';
import { createFriendsMetrics } from '../../src/services/friends/friendsMetrics.js';
import { seedRegisteredAccount } from '../helpers/auth-fixtures.js';
import { seedFriendRequest, seedFriendship } from '../helpers/friends-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

function seedBaseAccount(playerAccountModel, suffix) {
  return playerAccountModel.create({
    accountId: `account-${suffix}`,
    createdAt: '2026-03-15T20:00:00.000Z',
    creationSource: 'seeded_test',
    emailCanonical: `${suffix}@example.com`,
    passwordHash: `hash-${suffix}`,
    role: 'registered_user',
    status: 'active',
    username: `user_${suffix}`
  });
}

test('friend helpers normalize expiry defaults, canonical ordering, and privacy-safe presence', () => {
  const createdRequest = createFriendRequest({
    createdAt: '2026-03-15T20:00:00.000Z',
    recipientUserId: 'account-b',
    requesterUserId: 'account-a'
  });
  const overriddenRequest = createFriendRequest({
    createdAt: '2026-03-15T20:00:00.000Z',
    expiresAt: '2026-03-15T21:00:00.000Z',
    recipientUserId: 'account-b',
    requesterUserId: 'account-a',
    status: FRIEND_REQUEST_STATUS.ACCEPTED,
    updatedAt: '2026-03-15T20:30:00.000Z'
  });
  const friendship = createFriendship({
    createdAt: '2026-03-15T20:00:00.000Z',
    userIdA: 'z-user',
    userIdB: 'a-user'
  });
  const presence = createFriendPresenceSummary({
    isOnline: 1,
    userId: 'account-a',
    username: 'player-a'
  });

  assert.equal(createdRequest.status, 'pending');
  assert.equal(createdRequest.updatedAt, createdRequest.createdAt);
  assert.equal(
    isFriendRequestExpired(createdRequest, new Date('2026-03-22T20:00:00.000Z')),
    true
  );
  assert.equal(overriddenRequest.expiresAt, '2026-03-15T21:00:00.000Z');
  assert.equal(overriddenRequest.updatedAt, '2026-03-15T20:30:00.000Z');
  assert.deepEqual(friendship, {
    createdAt: '2026-03-15T20:00:00.000Z',
    friendshipId: friendship.friendshipId,
    userIdA: 'a-user',
    userIdB: 'z-user'
  });
  assert.deepEqual(presence, {
    activity: null,
    isOnline: true,
    lastSeenAt: null,
    userId: 'account-a',
    username: 'player-a'
  });
  assert.throws(() => {
    normalizeFriendPair('same-user', 'same-user');
  }, /two distinct users/i);
});

test('friends realtime publisher and notifier expose replayable, redacted events', () => {
  const publisher = createFriendsEventsPublisher();
  const notifier = createFriendRequestNotifier();
  const requesterStreamId = createFriendsStreamId({
    userId: 'account-requester'
  });
  const observedEvents = [];
  const unsubscribe = publisher.subscribe(requesterStreamId, (event) => {
    observedEvents.push(event);
  });

  publishFriendsEvent({
    eventType: 'friends.request.sent',
    friendsEventsPublisher: publisher,
    payload: {
      requestId: 'request-1'
    },
    userIds: ['account-requester', 'account-recipient']
  });
  publishFriendsEvent({
    eventType: 'friends.noop',
    friendsEventsPublisher: null,
    payload: {
      ignored: true
    },
    userIds: ['account-requester']
  });
  unsubscribe();
  notifier.notifyRequestReceived({
    expiresAt: '2026-03-22T20:00:00.000Z',
    recipientUserId: 'account-recipient',
    requestId: 'request-1',
    requesterUserId: 'account-requester',
    requesterUsername: 'requester-name'
  });
  notifier.notifyRequestDeclined({
    declinedAt: '2026-03-15T20:05:00.000Z',
    recipientUserId: 'account-recipient',
    recipientUsername: 'recipient-name',
    requestId: 'request-1',
    requesterUserId: 'account-requester'
  });

  assert.equal(observedEvents.length, 1);
  assert.equal(publisher.listPublishedEvents(requesterStreamId).length, 1);
  assert.deepEqual(notifier.listNotifications('missing-user'), []);
  assert.deepEqual(
    notifier.listNotifications('account-recipient')[0],
    {
      expiresAt: '2026-03-22T20:00:00.000Z',
      requestId: 'request-1',
      requesterUserId: 'account-requester',
      requesterUsername: 'requester-name',
      type: 'friend_request.received'
    }
  );
  assert.deepEqual(
    notifier.listNotifications('account-requester')[0],
    {
      declinedAt: '2026-03-15T20:05:00.000Z',
      recipientUserId: 'account-recipient',
      recipientUsername: 'recipient-name',
      requestId: 'request-1',
      type: 'friend_request.declined'
    }
  );
  publisher.clear();
  notifier.clear();
  assert.deepEqual(publisher.listPublishedEvents(requesterStreamId), []);
  assert.deepEqual(notifier.listNotifications('account-requester'), []);
});

test('friendship and request repositories persist, query, expire, and remove records', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const playerAccountModel = createPlayerAccountModel({ db });
    seedBaseAccount(playerAccountModel, 'repo-a');
    seedBaseAccount(playerAccountModel, 'repo-b');
    seedBaseAccount(playerAccountModel, 'repo-c');
    const friendshipRepository = createFriendshipRepository({ db });
    const friendRequestRepository = createFriendRequestRepository({ db });

    assert.equal(friendshipRepository.findByUsers('account-repo-a', 'account-repo-b'), null);
    friendshipRepository.create({
      createdAt: '2026-03-15T20:00:00.000Z',
      userIdA: 'account-repo-b',
      userIdB: 'account-repo-a'
    });
    const request = friendRequestRepository.create({
      createdAt: '2026-03-15T20:00:00.000Z',
      expiresAt: '2026-03-15T20:30:00.000Z',
      recipientUserId: 'account-repo-b',
      requesterUserId: 'account-repo-c'
    });

    assert.equal(friendshipRepository.countByUser('account-repo-a'), 1);
    assert.equal(friendshipRepository.listByUser('account-repo-a').length, 1);
    assert.deepEqual(friendshipRepository.listFriendIdsByUser('account-repo-a'), ['account-repo-b']);
    assert.equal(
      friendRequestRepository.findPendingBetweenUsers('account-repo-b', 'account-repo-c').requestId,
      request.requestId
    );
    assert.equal(friendRequestRepository.listIncomingPending('account-repo-b').length, 1);
    assert.equal(friendRequestRepository.listOutgoingPending('account-repo-c').length, 1);
    assert.equal(friendRequestRepository.expirePendingRequests('2026-03-15T21:00:00.000Z').length, 1);
    assert.equal(friendRequestRepository.findById(request.requestId).status, 'expired');
    assert.equal(friendshipRepository.deleteByUsers('account-repo-a', 'account-repo-b'), true);
    assert.equal(friendshipRepository.deleteByUsers('account-repo-a', 'account-repo-b'), false);
  } finally {
    db.close();
  }
});

test('friends idempotency service replays stored responses and rejects key reuse', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const playerAccountModel = createPlayerAccountModel({ db });
    seedBaseAccount(playerAccountModel, 'idempotency');
    const service = createFriendsIdempotencyService({
      clock: {
        now: () => new Date('2026-03-15T20:00:00.000Z')
      },
      db
    });
    let executionCount = 0;

    const noKeyResult = service.replayOrExecute({
      actorUserId: 'account-idempotency',
      execute: () => {
        executionCount += 1;
        return {
          body: {
            ok: true
          },
          status: 200
        };
      },
      idempotencyKey: null,
      operation: 'friend_request_create',
      requestFingerprint: '{}'
    });
    const createdResult = service.replayOrExecute({
      actorUserId: 'account-idempotency',
      execute: () => {
        executionCount += 1;
        return {
          body: {
            requestId: 'request-1'
          },
          status: 201
        };
      },
      idempotencyKey: 'key-1',
      operation: 'friend_request_create',
      requestFingerprint: '{"username":"target"}'
    });
    const replayedResult = service.replayOrExecute({
      actorUserId: 'account-idempotency',
      execute: () => {
        executionCount += 1;
        return {
          body: {
            requestId: 'request-2'
          },
          status: 201
        };
      },
      idempotencyKey: 'key-1',
      operation: 'friend_request_create',
      requestFingerprint: '{"username":"target"}'
    });
    const failedResult = service.replayOrExecute({
      actorUserId: 'account-idempotency',
      execute: () => {
        throw createFriendsApiError({
          code: 'USER_NOT_FOUND',
          message: 'User not found.',
          status: 404
        });
      },
      idempotencyKey: 'key-2',
      operation: 'friend_request_create',
      requestFingerprint: '{"username":"missing"}'
    });
    const replayedFailure = service.replayOrExecute({
      actorUserId: 'account-idempotency',
      execute: () => {
        executionCount += 1;
        return {
          body: {},
          status: 500
        };
      },
      idempotencyKey: 'key-2',
      operation: 'friend_request_create',
      requestFingerprint: '{"username":"missing"}'
    });

    assert.deepEqual(noKeyResult, {
      body: {
        ok: true
      },
      status: 200
    });
    assert.equal(createdResult.body.requestId, 'request-1');
    assert.deepEqual(replayedResult, createdResult);
    assert.deepEqual(failedResult, {
      body: {
        errorCode: 'USER_NOT_FOUND',
        message: 'User not found.'
      },
      status: 404
    });
    assert.deepEqual(replayedFailure, failedResult);
    assert.equal(executionCount, 2);

    assert.throws(() => {
      service.replayOrExecute({
        actorUserId: 'account-idempotency',
        execute: () => ({
          body: {},
          status: 200
        }),
        idempotencyKey: 'key-1',
        operation: 'friend_request_create',
        requestFingerprint: '{"username":"different"}'
      });
    }, /Idempotency-Key/i);
    assert.throws(() => {
      service.replayOrExecute({
        actorUserId: 'account-idempotency',
        execute: () => {
          throw new Error('boom');
        },
        idempotencyKey: 'key-3',
        operation: 'friend_request_create',
        requestFingerprint: '{}'
      });
    }, /boom/);
  } finally {
    db.close();
  }
});

test('friends metrics, search service, expiry worker, presence service, and response service cover direct branches', async () => {
  const metrics = createFriendsMetrics();
  metrics.recordFriendsListViewed();
  metrics.recordRequestCreated();
  metrics.recordRequestAccepted();
  metrics.recordRequestDeclined();
  metrics.recordFriendRemoved();
  metrics.recordRequestExpired(2);
  assert.deepEqual(metrics.snapshot(), {
    friend_removed: 1,
    friend_request_accepted: 1,
    friend_request_created: 1,
    friend_request_declined: 1,
    friend_request_expired: 2,
    friends_list_viewed: 1
  });
  metrics.reset();
  assert.deepEqual(metrics.snapshot(), {});

  const { context } = createTestApp({
    now: () => new Date('2026-03-15T20:00:00.000Z')
  });
  const requester = await seedRegisteredAccount(context, {
    suffix: 'unit-friends-requester'
  });
  const recipient = await seedRegisteredAccount(context, {
    suffix: 'unit-friends-recipient'
  });
  const inactive = await seedRegisteredAccount(context, {
    status: 'disabled',
    suffix: 'unit-friends-inactive'
  });
  seedFriendship(context, {
    createdAt: '2026-03-15T20:00:00.000Z',
    userIdA: requester.accountId,
    userIdB: recipient.accountId
  });
  seedFriendship(context, {
    createdAt: '2026-03-15T20:00:00.000Z',
    userIdA: requester.accountId,
    userIdB: inactive.accountId
  });
  const searchService = createFriendSearchService({
    playerAccountModel: context.models.playerAccountModel
  });
  const failingSearchService = createFriendSearchService({
    playerAccountModel: context.models.playerAccountModel,
    testControls: {
      friendsServiceFailuresRemaining: 1
    }
  });
  const fallingBackPresenceService = createFriendPresenceService({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    playerAccountModel: context.models.playerAccountModel
  });
  const strictPresenceService = createFriendPresenceService({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    friendshipRepository: context.models.friendshipRepository,
    playerAccountModel: context.models.playerAccountModel
  });
  const expiryWorker = createFriendRequestExpiryWorker({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestRepository: context.models.friendRequestRepository
  });
  const alreadyAcceptedRequest = seedFriendRequest(context, {
    recipientUserId: recipient.accountId,
    requesterUserId: requester.accountId,
    status: 'accepted',
    updatedAt: '2026-03-15T20:00:00.000Z'
  });
  const alreadyDeclinedRequest = seedFriendRequest(context, {
    recipientUserId: recipient.accountId,
    requesterUserId: inactive.accountId,
    status: 'declined',
    updatedAt: '2026-03-15T20:00:00.000Z'
  });
  const responseService = createFriendRequestResponseService({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestExpiryWorker: expiryWorker,
    friendRequestNotifier: createFriendRequestNotifier(),
    friendRequestRepository: context.models.friendRequestRepository,
    friendshipRepository: context.models.friendshipRepository,
    friendsEventsPublisher: createFriendsEventsPublisher(),
    friendsLimitPolicy: createFriendsLimitPolicy(),
    friendsMetrics: createFriendsMetrics(),
    playerAccountModel: context.models.playerAccountModel
  });

  assert.deepEqual(searchService.search({
    query: '   ',
    sessionAccountId: requester.accountId
  }), {
    results: []
  });
  assert.equal(
    searchService.search({
      query: 'unit_friends',
      sessionAccountId: requester.accountId
    }).results.length >= 1,
    true
  );
  assert.throws(() => {
    failingSearchService.search({
      query: 'anything',
      sessionAccountId: requester.accountId
    });
  }, /Friends list unavailable/i);
  assert.equal(
    fallingBackPresenceService.listFriends(requester.accountId).length >= 1,
    true
  );
  assert.deepEqual(
    strictPresenceService.listFriends(requester.accountId).map((friend) => friend.playerId),
    [recipient.accountId]
  );
  assert.deepEqual(expiryWorker.expirePendingRequests(), []);
  assert.equal(
    responseService.acceptRequest({
      requestId: alreadyAcceptedRequest.requestId,
      sessionAccountId: recipient.accountId
    }).friendshipId,
    context.models.friendshipRepository.findByUsers(requester.accountId, recipient.accountId)
      .friendshipId
  );
  assert.equal(
    responseService.declineRequest({
      requestId: alreadyDeclinedRequest.requestId,
      sessionAccountId: recipient.accountId
    }).status,
    'declined'
  );
  assert.throws(() => {
    responseService.declineRequest({
      requestId: alreadyAcceptedRequest.requestId,
      sessionAccountId: recipient.accountId
    });
  }, /Only pending friend requests can be declined/i);
});
