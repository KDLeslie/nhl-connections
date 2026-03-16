/* Purpose: Close UC-21 coverage gaps for defensive friends routes and service branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createFriendsRouter } from '../../src/api/friends/friendsRoutes.js';
import { createFriendRemoveService } from '../../src/services/friends/friendRemoveService.js';
import { createFriendRequestResponseService } from '../../src/services/friends/friendRequestResponseService.js';
import { createFriendRequestService } from '../../src/services/friends/friendRequestService.js';
import { createFriendSearchService } from '../../src/services/friends/friendSearchService.js';
import { createFriendsLimitPolicy } from '../../src/services/friends/friendsLimitPolicy.js';
import { createFriendsListService } from '../../src/services/friends/friendsListService.js';
import {
  postAcceptFriendRequest,
  searchFriends,
  postDeclineFriendRequest,
  startTestServer
} from '../helpers/http.js';

test('friends limit policy and search service cover nullish and cap branches', () => {
  const policy = createFriendsLimitPolicy({
    maxFriends: 2
  });
  const searchService = createFriendSearchService({
    playerAccountModel: {
      listAll() {
        return [
          {
            accountId: 'account-self',
            role: 'registered_user',
            status: 'active',
            username: 'self_user'
          },
          {
            accountId: 'account-alpha',
            role: 'registered_user',
            status: 'active',
            username: 'AlphaPlayer'
          },
          {
            accountId: 'account-disabled',
            role: 'registered_user',
            status: 'disabled',
            username: 'AlphaDisabled'
          },
          {
            accountId: 'account-guest',
            role: 'guest',
            status: 'active',
            username: 'AlphaGuest'
          }
        ];
      }
    }
  });

  assert.doesNotThrow(() => {
    policy.assertCanCreateFriendship({
      leftCount: 1,
      rightCount: 1
    });
  });
  assert.throws(() => {
    policy.assertCanCreateFriendship({
      leftCount: 2,
      rightCount: 1
    });
  }, /limited to 2 players/i);
  assert.deepEqual(searchService.search({
    query: undefined,
    sessionAccountId: 'account-self'
  }), {
    results: []
  });
  assert.deepEqual(searchService.search({
    query: 'alpha',
    sessionAccountId: 'account-self'
  }), {
    results: [
      {
        userId: 'account-alpha',
        username: 'AlphaPlayer'
      }
    ]
  });
});

test('friends list service filters inactive friends and falls back to ids for missing account lookups', () => {
  let expiryRuns = 0;
  let listViewMetrics = 0;
  const friendsListService = createFriendsListService({
    authenticatedSessionModel: {
      findActiveByAccountId(accountId) {
        return accountId === 'friend-online'
          ? {
              lastAuthenticatedAt: '2026-03-15T20:00:00.000Z'
            }
          : null;
      }
    },
    friendRequestExpiryWorker: {
      expirePendingRequests() {
        expiryRuns += 1;
      }
    },
    friendRequestRepository: {
      listIncomingPending() {
        return [
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            requestId: 'request-incoming-known',
            requesterUserId: 'requester-known',
            status: 'pending'
          },
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            requestId: 'request-incoming',
            requesterUserId: 'missing-requester',
            status: 'pending'
          }
        ];
      },
      listOutgoingPending() {
        return [
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            recipientUserId: 'recipient-known',
            requestId: 'request-outgoing-known',
            status: 'pending'
          },
          {
            expiresAt: '2026-03-22T20:00:00.000Z',
            recipientUserId: 'missing-recipient',
            requestId: 'request-outgoing',
            status: 'pending'
          }
        ];
      }
    },
    friendshipRepository: {
      listFriendIdsByUser() {
        return ['friend-disabled', 'friend-online', 'friend-offline'];
      }
    },
    friendsMetrics: {
      recordFriendsListViewed() {
        listViewMetrics += 1;
      }
    },
    playerAccountModel: {
      findById(accountId) {
        if (accountId === 'friend-online') {
          return {
            accountId,
            role: 'registered_user',
            status: 'active',
            username: 'online_friend'
          };
        }

        if (accountId === 'friend-offline') {
          return {
            accountId,
            role: 'registered_user',
            status: 'active',
            username: 'offline_friend'
          };
        }

        if (accountId === 'friend-disabled') {
          return {
            accountId,
            role: 'registered_user',
            status: 'disabled',
            username: 'disabled_friend'
          };
        }

        if (accountId === 'requester-known') {
          return {
            accountId,
            role: 'registered_user',
            status: 'active',
            username: 'known_requester'
          };
        }

        if (accountId === 'recipient-known') {
          return {
            accountId,
            role: 'registered_user',
            status: 'active',
            username: 'known_recipient'
          };
        }

        return null;
      }
    }
  });

  assert.deepEqual(friendsListService.getSummary({
    sessionAccountId: 'session-user'
  }), {
    friends: [
      {
        activity: null,
        isOnline: false,
        lastSeenAt: null,
        userId: 'friend-offline',
        username: 'offline_friend'
      },
      {
        activity: null,
        isOnline: true,
        lastSeenAt: '2026-03-15T20:00:00.000Z',
        userId: 'friend-online',
        username: 'online_friend'
      }
    ],
    incomingRequests: [
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        requestId: 'request-incoming-known',
        requesterUserId: 'requester-known',
        status: 'pending',
        username: 'known_requester'
      },
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        requestId: 'request-incoming',
        requesterUserId: 'missing-requester',
        status: 'pending',
        username: 'missing-requester'
      }
    ],
    outgoingRequests: [
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'recipient-known',
        requestId: 'request-outgoing-known',
        status: 'pending',
        username: 'known_recipient'
      },
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'missing-recipient',
        requestId: 'request-outgoing',
        status: 'pending',
        username: 'missing-recipient'
      }
    ]
  });
  assert.equal(expiryRuns, 1);
  assert.equal(listViewMetrics, 1);
});

test('friend request service fails fast for unavailable backends and blank usernames', () => {
  let expiryRuns = 0;
  let lookupRuns = 0;
  const sharedOptions = {
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestExpiryWorker: {
      expirePendingRequests() {
        expiryRuns += 1;
      }
    },
    friendRequestNotifier: null,
    friendRequestRepository: {
      create() {
        throw new Error('create should not run');
      },
      findPendingBetweenUsers() {
        return null;
      }
    },
    friendshipRepository: {
      countByUser() {
        return 0;
      },
      findByUsers() {
        return null;
      }
    },
    friendsEventsPublisher: null,
    friendsLimitPolicy: createFriendsLimitPolicy(),
    friendsMetrics: null,
    playerAccountModel: {
      findById() {
        lookupRuns += 1;
        return null;
      },
      findByUsername() {
        lookupRuns += 1;
        return null;
      }
    }
  };
  const unavailableService = createFriendRequestService({
    ...sharedOptions,
    testControls: {
      friendsServiceFailuresRemaining: 1
    }
  });
  const validatingService = createFriendRequestService(sharedOptions);

  assert.throws(() => {
    unavailableService.createRequest({
      sessionAccountId: 'session-user',
      username: 'target_user'
    });
  }, /Friends list unavailable/i);
  assert.equal(expiryRuns, 0);

  assert.throws(() => {
    validatingService.createRequest({
      sessionAccountId: 'session-user',
      username: undefined
    });
  }, /username is required/i);
  assert.throws(() => {
    validatingService.createRequest({
      sessionAccountId: 'session-user',
      username: '   '
    });
  }, /username is required/i);
  assert.equal(expiryRuns, 2);
  assert.equal(lookupRuns, 0);
});

test('friend request service falls back to the requester id when the sender account lookup misses', () => {
  const receivedNotifications = [];
  const service = createFriendRequestService({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestExpiryWorker: {
      expirePendingRequests() {}
    },
    friendRequestNotifier: {
      notifyRequestReceived(payload) {
        receivedNotifications.push(payload);
      }
    },
    friendRequestRepository: {
      create(request) {
        return {
          ...request,
          requestId: 'request-1'
        };
      },
      findPendingBetweenUsers() {
        return null;
      }
    },
    friendshipRepository: {
      countByUser() {
        return 0;
      },
      findByUsers() {
        return null;
      }
    },
    friendsEventsPublisher: null,
    friendsLimitPolicy: createFriendsLimitPolicy(),
    friendsMetrics: null,
    playerAccountModel: {
      findById() {
        return null;
      },
      findByUsername(username) {
        return {
          accountId: 'recipient-user',
          role: 'registered_user',
          status: 'active',
          username
        };
      }
    }
  });

  const createdRequest = service.createRequest({
    sessionAccountId: 'session-user',
    username: 'target_user'
  });

  assert.deepEqual(receivedNotifications, [
    {
      expiresAt: createdRequest.expiresAt,
      recipientUserId: 'recipient-user',
      requestId: 'request-1',
      requesterUserId: 'session-user',
      requesterUsername: 'session-user'
    }
  ]);
});

test('friend request response service expires stale requests and rejects invalid accept states', () => {
  const updatedStatuses = [];
  let expiryRuns = 0;
  const requests = new Map([
    [
      'already-expired',
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'recipient-user',
        requestId: 'already-expired',
        requesterUserId: 'requester-user',
        status: 'expired',
        updatedAt: '2026-03-15T19:00:00.000Z'
      }
    ],
    [
      'stale-pending',
      {
        expiresAt: '2026-03-15T19:00:00.000Z',
        recipientUserId: 'recipient-user',
        requestId: 'stale-pending',
        requesterUserId: 'requester-user',
        status: 'pending',
        updatedAt: '2026-03-15T18:00:00.000Z'
      }
    ],
    [
      'declined-request',
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'recipient-user',
        requestId: 'declined-request',
        requesterUserId: 'requester-user',
        status: 'declined',
        updatedAt: '2026-03-15T19:30:00.000Z'
      }
    ]
  ]);
  const service = createFriendRequestResponseService({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestExpiryWorker: {
      expirePendingRequests() {
        expiryRuns += 1;
      }
    },
    friendRequestNotifier: null,
    friendRequestRepository: {
      findById(requestId) {
        return requests.get(requestId) ?? null;
      },
      updateStatus(update) {
        updatedStatuses.push(update);
        const currentRequest = requests.get(update.requestId);
        const updatedRequest = {
          ...currentRequest,
          status: update.status,
          updatedAt: update.updatedAt
        };
        requests.set(update.requestId, updatedRequest);
        return updatedRequest;
      }
    },
    friendshipRepository: {
      countByUser() {
        return 0;
      },
      create() {
        throw new Error('friendship creation should not run');
      },
      findByUsers() {
        return null;
      },
      listFriendIdsByUser() {
        return [];
      }
    },
    friendsEventsPublisher: null,
    friendsLimitPolicy: createFriendsLimitPolicy(),
    friendsMetrics: null,
    playerAccountModel: {
      findById() {
        return null;
      }
    }
  });

  assert.throws(() => {
    service.acceptRequest({
      requestId: 'already-expired',
      sessionAccountId: 'recipient-user'
    });
  }, /friend request has expired/i);
  assert.throws(() => {
    service.acceptRequest({
      requestId: 'stale-pending',
      sessionAccountId: 'recipient-user'
    });
  }, /friend request has expired/i);
  assert.throws(() => {
    service.acceptRequest({
      requestId: 'declined-request',
      sessionAccountId: 'recipient-user'
    });
  }, /Only pending friend requests can be accepted/i);
  assert.throws(() => {
    service.declineRequest({
      requestId: 'missing-request',
      sessionAccountId: 'recipient-user'
    });
  }, /Friend request not found/i);

  assert.equal(expiryRuns, 4);
  assert.deepEqual(updatedStatuses, [
    {
      requestId: 'stale-pending',
      status: 'expired',
      updatedAt: '2026-03-15T20:00:00.000Z'
    }
  ]);
});

test('friend request response service can fail fast before loading the request', () => {
  let lookupRuns = 0;
  const service = createFriendRequestResponseService({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestExpiryWorker: {
      expirePendingRequests() {
        lookupRuns += 1;
      }
    },
    friendRequestNotifier: null,
    friendRequestRepository: {
      findById() {
        lookupRuns += 1;
        return null;
      }
    },
    friendshipRepository: {
      countByUser() {
        return 0;
      },
      create() {
        throw new Error('should not create friendships');
      },
      findByUsers() {
        return null;
      },
      listFriendIdsByUser() {
        return [];
      }
    },
    friendsEventsPublisher: null,
    friendsLimitPolicy: createFriendsLimitPolicy(),
    friendsMetrics: null,
    playerAccountModel: {
      findById() {
        return null;
      }
    },
    testControls: {
      friendsServiceFailuresRemaining: 1
    }
  });

  assert.throws(() => {
    service.acceptRequest({
      requestId: 'request-1',
      sessionAccountId: 'recipient-user'
    });
  }, /Friends list unavailable/i);
  assert.equal(lookupRuns, 0);
});

test('friend request response service falls back to the recipient id in decline notifications', () => {
  const notifications = [];
  const requests = new Map([
    [
      'pending-request',
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'recipient-user',
        requestId: 'pending-request',
        requesterUserId: 'requester-user',
        status: 'pending',
        updatedAt: '2026-03-15T19:00:00.000Z'
      }
    ]
  ]);
  const service = createFriendRequestResponseService({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendRequestExpiryWorker: {
      expirePendingRequests() {}
    },
    friendRequestNotifier: {
      notifyRequestDeclined(payload) {
        notifications.push(payload);
      }
    },
    friendRequestRepository: {
      findById(requestId) {
        return requests.get(requestId) ?? null;
      },
      updateStatus(update) {
        const currentRequest = requests.get(update.requestId);
        const updatedRequest = {
          ...currentRequest,
          status: update.status,
          updatedAt: update.updatedAt
        };
        requests.set(update.requestId, updatedRequest);
        return updatedRequest;
      }
    },
    friendshipRepository: {
      countByUser() {
        return 0;
      },
      create() {
        throw new Error('should not create friendships');
      },
      findByUsers() {
        return null;
      },
      listFriendIdsByUser() {
        return [];
      }
    },
    friendsEventsPublisher: null,
    friendsLimitPolicy: createFriendsLimitPolicy(),
    friendsMetrics: null,
    playerAccountModel: {
      findById() {
        return null;
      }
    }
  });

  const declinedRequest = service.declineRequest({
    requestId: 'pending-request',
    sessionAccountId: 'recipient-user'
  });

  assert.equal(declinedRequest.status, 'declined');
  assert.deepEqual(notifications, [
    {
      declinedAt: '2026-03-15T20:00:00.000Z',
      recipientUserId: 'recipient-user',
      recipientUsername: 'recipient-user',
      requestId: 'pending-request',
      requesterUserId: 'requester-user'
    }
  ]);
});

test('friend remove service exposes temporary unavailability before deleting friendships', () => {
  let deleteCalls = 0;
  const service = createFriendRemoveService({
    clock: {
      now: () => new Date('2026-03-15T20:00:00.000Z')
    },
    friendshipRepository: {
      deleteByUsers() {
        deleteCalls += 1;
        return true;
      },
      listFriendIdsByUser() {
        return [];
      }
    },
    testControls: {
      friendsServiceFailuresRemaining: 1
    }
  });

  assert.throws(() => {
    service.removeFriend({
      friendUserId: 'friend-user',
      sessionAccountId: 'session-user'
    });
  }, /Friends list unavailable/i);
  assert.equal(deleteCalls, 0);
});

function createFriendsRouterCoverageApp() {
  const app = express();
  const observedIdempotencyKeys = [];

  app.use(express.json());
  app.use((request, _response, next) => {
    request.authenticatedSession = {
      accountId: 'account-host'
    };
    next();
  });
  app.use('/api', createFriendsRouter({
    friendRemoveService: {
      removeFriend() {
        return {
          removed: true
        };
      }
    },
    friendRequestResponseService: {
      acceptRequest() {
        throw new Error('accept route boom');
      },
      declineRequest() {
        throw new Error('decline route boom');
      }
    },
    friendRequestService: {
      createRequest() {
        return {
          requestId: 'request-1'
        };
      }
    },
    friendSearchService: {
      search() {
        return {
          results: []
        };
      }
    },
    friendsIdempotencyService: {
      replayOrExecute({ execute, idempotencyKey }) {
        observedIdempotencyKeys.push(idempotencyKey);
        return execute();
      }
    },
    friendsListService: {
      getSummary() {
        return {
          friends: [],
          incomingRequests: [],
          outgoingRequests: []
        };
      }
    },
    requireRole: {
      requireRole() {
        return (_request, _response, next) => {
          next();
        };
      }
    }
  }));
  app.use(errorHandler);

  return {
    app,
    observedIdempotencyKeys
  };
}

test('friends router forwards accept and decline failures through error middleware', async () => {
  const { app, observedIdempotencyKeys } = createFriendsRouterCoverageApp();
  const server = await startTestServer(app);

  try {
    const acceptResponse = await postAcceptFriendRequest(
      server.baseUrl,
      'request-1',
      {
        'idempotency-key': ' accept-key '
      }
    );
    const declineResponse = await postDeclineFriendRequest(
      server.baseUrl,
      'request-1',
      {
        'idempotency-key': 'decline-key'
      }
    );

    assert.equal(acceptResponse.status, 500);
    assert.deepEqual(acceptResponse.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
    assert.equal(declineResponse.status, 500);
    assert.deepEqual(declineResponse.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
    assert.deepEqual(observedIdempotencyKeys, ['accept-key', 'decline-key']);
  } finally {
    await server.close();
  }
});

test('friends router forwards search failures through error middleware', async () => {
  const app = express();

  app.use(express.json());
  app.use((request, _response, next) => {
    request.authenticatedSession = {
      accountId: 'account-host'
    };
    next();
  });
  app.use('/api', createFriendsRouter({
    friendRemoveService: {
      removeFriend() {
        return {
          removed: true
        };
      }
    },
    friendRequestResponseService: {
      acceptRequest() {
        return {
          friendshipId: 'friendship-1'
        };
      },
      declineRequest() {
        return {
          requestId: 'request-1'
        };
      }
    },
    friendRequestService: {
      createRequest() {
        return {
          requestId: 'request-1'
        };
      }
    },
    friendSearchService: {
      search() {
        throw new Error('search route boom');
      }
    },
    friendsIdempotencyService: {
      replayOrExecute({ execute }) {
        return execute();
      }
    },
    friendsListService: {
      getSummary() {
        return {
          friends: [],
          incomingRequests: [],
          outgoingRequests: []
        };
      }
    },
    requireRole: {
      requireRole() {
        return (_request, _response, next) => {
          next();
        };
      }
    }
  }));
  app.use(errorHandler);

  const server = await startTestServer(app);

  try {
    const response = await searchFriends(server.baseUrl, 'target');

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
  } finally {
    await server.close();
  }
});
