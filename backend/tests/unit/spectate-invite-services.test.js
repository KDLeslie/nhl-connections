/* Purpose: Close UC-20 unit-coverage gaps across spectate invite models, services, adapters, and telemetry helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import {
  createSpectateInviteApiError,
  createSpectateInviteError,
  SPECTATE_INVITE_ERROR_CODES
} from '../../src/api/errors/spectateInviteErrors.js';
import { SPECTATE_INVITE_PERMISSION, createRbacGuard } from '../../src/middleware/rbac.js';
import {
  createSpectateInviteRecord,
  isSpectateInviteActive,
  isSpectateInviteExpired,
  resolveSpectateInviteStatusFromDelivery,
  SPECTATE_DELIVERY_CHANNEL,
  SPECTATE_DELIVERY_STATUS,
  SPECTATE_INVITE_STATUS
} from '../../src/models/SpectateInvite.js';
import {
  createSpectatorPresence
} from '../../src/models/SpectatorPresence.js';
import {
  createSpectatorSessionRecord,
  isActiveSpectatorSession,
  SPECTATOR_SESSION_STATUS
} from '../../src/models/SpectatorSession.js';
import { createSpectateInviteNotifier } from '../../src/notifications/spectateInviteNotifier.js';
import {
  createSpectateInviteEventsPublisher,
  createSpectateInviteStreamId,
  publishSpectateInviteEvent
} from '../../src/realtime/spectateInviteEvents.js';
import { createFriendsPresenceService } from '../../src/services/friends/friendsPresenceService.js';
import { createSpectatorInputGuard } from '../../src/services/match/spectatorInputGuard.js';
import { createSpectateInviteAcceptanceService } from '../../src/services/spectate/spectateInviteAcceptanceService.js';
import { createSpectateInviteMetrics } from '../../src/services/spectate/spectateInviteMetrics.js';
import { createSpectateInviteQueueWorker } from '../../src/services/spectate/spectateInviteQueueWorker.js';
import { createSpectateInviteRepository } from '../../src/services/spectate/spectateInviteRepository.js';
import {
  createSpectateInviteRetryPolicy,
  SPECTATE_INVITE_LIMITS
} from '../../src/services/spectate/spectateInviteRetryPolicy.js';
import { createSpectateInviteService } from '../../src/services/spectate/spectateInviteService.js';
import { createSpectateRealtimeJoinService } from '../../src/services/spectate/spectateRealtimeJoinService.js';
import { createSpectateStateFilter } from '../../src/services/spectate/spectateStateFilter.js';
import { createFakeClock } from '../helpers/test-app.js';

function expectApiError(code, status) {
  return (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.errorCode, code);
    if (status !== undefined) {
      assert.equal(error.status, status);
    }
    return true;
  };
}

function createMatch(overrides = {}) {
  return {
    activeTurnParticipantId: 'participant-host',
    chainPlayerIds: ['8478402', '8478403'],
    currentPlayerId: '8478403',
    matchId: 'match-uc20-unit',
    maxSpectators: 3,
    participants: [
      {
        accountId: 'host-account',
        participantId: 'participant-host',
        role: 'registered_user'
      },
      {
        accountId: 'teammate-account',
        participantId: 'participant-teammate',
        role: 'registered_user'
      }
    ],
    spectatorModeEnabled: true,
    status: 'active',
    turnId: 'turn-1',
    turnSequence: 1,
    validationDetails: {
      shouldNotReachSpectators: true
    },
    ...overrides
  };
}

test('spectate invite models and error helpers expose stable defaults and activity rules', () => {
  const createdAt = '2026-03-24T18:00:00.000Z';
  const defaultInvite = createSpectateInviteRecord({
    createdAt,
    friendUserId: 'friend-account',
    matchId: 'match-1',
    senderUserId: 'host-account'
  });
  const explicitInvite = createSpectateInviteRecord({
    createdAt,
    deliveryChannel: SPECTATE_DELIVERY_CHANNEL.PUSH,
    deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
    expiresAt: '2026-03-25T06:00:00.000Z',
    friendUserId: 'friend-explicit',
    inviteId: 'invite-explicit',
    lastErrorCode: 'DELIVERY_FAILED',
    matchId: 'match-2',
    senderUserId: 'host-account',
    status: SPECTATE_INVITE_STATUS.REJECTED,
    updatedAt: '2026-03-24T18:01:00.000Z'
  });
  const defaultPresence = createSpectatorPresence({
    displayName: 'Friend',
    isOnline: true,
    userId: 'friend-account'
  });
  const defaultSession = createSpectatorSessionRecord({
    matchId: 'match-1',
    spectatorUserId: 'spectator-account'
  });
  const activeSession = createSpectatorSessionRecord({
    connectionId: 'connection-1',
    connectedAt: createdAt,
    matchId: 'match-1',
    sessionId: 'session-active',
    spectatorUserId: 'spectator-account',
    status: SPECTATOR_SESSION_STATUS.ACTIVE
  });

  assert.equal(resolveSpectateInviteStatusFromDelivery(SPECTATE_DELIVERY_STATUS.DELIVERED), 'delivered');
  assert.equal(resolveSpectateInviteStatusFromDelivery(SPECTATE_DELIVERY_STATUS.QUEUED), 'queued');
  assert.equal(resolveSpectateInviteStatusFromDelivery(SPECTATE_DELIVERY_STATUS.FAILED), 'failed');

  assert.equal(defaultInvite.deliveryChannel, 'mixed');
  assert.equal(defaultInvite.deliveryStatus, 'delivered');
  assert.equal(defaultInvite.status, 'delivered');
  assert.equal(defaultInvite.updatedAt, createdAt);
  assert.equal(typeof defaultInvite.inviteId, 'string');
  assert.equal(
    defaultInvite.expiresAt,
    '2026-03-25T18:00:00.000Z'
  );
  assert.deepEqual(explicitInvite, {
    createdAt,
    deliveryChannel: 'push',
    deliveryStatus: 'queued',
    expiresAt: '2026-03-25T06:00:00.000Z',
    friendUserId: 'friend-explicit',
    inviteId: 'invite-explicit',
    lastErrorCode: 'DELIVERY_FAILED',
    matchId: 'match-2',
    senderUserId: 'host-account',
    status: 'rejected',
    updatedAt: '2026-03-24T18:01:00.000Z'
  });

  assert.equal(isSpectateInviteExpired(defaultInvite, new Date('2026-03-25T17:59:59.000Z')), false);
  assert.equal(isSpectateInviteExpired(defaultInvite, new Date('2026-03-25T18:00:00.000Z')), true);
  assert.equal(
    isSpectateInviteActive(
      {
        expiresAt: '2026-03-25T18:00:00.000Z',
        status: SPECTATE_INVITE_STATUS.DELIVERED
      },
      new Date('2026-03-25T17:00:00.000Z')
    ),
    true
  );
  assert.equal(
    isSpectateInviteActive(
      {
        expiresAt: '2026-03-25T18:00:00.000Z',
        status: SPECTATE_INVITE_STATUS.FAILED
      },
      new Date('2026-03-25T17:00:00.000Z')
    ),
    true
  );
  assert.equal(
    isSpectateInviteActive(
      {
        expiresAt: '2026-03-25T18:00:00.000Z',
        status: SPECTATE_INVITE_STATUS.QUEUED
      },
      new Date('2026-03-25T17:00:00.000Z')
    ),
    true
  );
  assert.equal(
    isSpectateInviteActive(
      {
        expiresAt: '2026-03-25T18:00:00.000Z',
        status: SPECTATE_INVITE_STATUS.ACCEPTED
      },
      new Date('2026-03-25T17:00:00.000Z')
    ),
    false
  );
  assert.equal(
    isSpectateInviteActive(
      {
        expiresAt: '2026-03-25T18:00:00.000Z',
        status: SPECTATE_INVITE_STATUS.DELIVERED
      },
      new Date('2026-03-25T18:00:00.000Z')
    ),
    false
  );

  assert.deepEqual(defaultPresence, {
    displayName: 'Friend',
    isOnline: true,
    lastSeenAt: null,
    pushAvailable: true,
    userId: 'friend-account'
  });
  assert.equal(defaultSession.status, 'connecting');
  assert.equal(defaultSession.connectedAt, null);
  assert.equal(defaultSession.disconnectedAt, null);
  assert.equal(defaultSession.synchronizedState, null);
  assert.equal(
    defaultSession.connectionId,
    `spectator:match-1:spectator-account:${defaultSession.sessionId}`
  );
  assert.equal(activeSession.connectionId, 'connection-1');
  assert.equal(isActiveSpectatorSession(defaultSession), false);
  assert.equal(isActiveSpectatorSession(activeSession), true);

  const explicitApiError = createSpectateInviteApiError({
    code: SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST,
    details: {
      field: 'friendUserIds'
    },
    message: 'Request invalid.',
    retryAfterSeconds: 10,
    retryable: true,
    status: 400
  });
  assert.ok(explicitApiError instanceof ApiError);
  assert.equal(explicitApiError.errorCode, 'INVALID_REQUEST');
  assert.equal(explicitApiError.retryAfterSeconds, 10);
  assert.equal(explicitApiError.retryable, true);
  assert.equal(explicitApiError.details.field, 'friendUserIds');

  const catalogError = createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED, {
    details: {
      inviteId: 'invite-1'
    },
    retryAfterSeconds: 30
  });
  assert.equal(catalogError.errorCode, 'DELIVERY_FAILED');
  assert.equal(catalogError.status, 503);
  assert.equal(catalogError.retryable, true);
  assert.equal(catalogError.retryAfterSeconds, 30);
  assert.equal(catalogError.details.inviteId, 'invite-1');
  assert.throws(
    () => createSpectateInviteError('UNKNOWN_CODE'),
    /Unknown spectate invite error code/
  );
});

test('spectate notifier, realtime publisher, retry policy, metrics, state filter, and presence adapter cover delivery branches', () => {
  const streamId = createSpectateInviteStreamId({
    matchId: 'match-events'
  });
  const publisher = createSpectateInviteEventsPublisher();
  const observedEvents = [];
  const unsubscribe = publisher.subscribe(streamId, (event) => {
    observedEvents.push(event);
  });

  const firstEvent = publisher.publish({
    eventType: 'spectate_invite.sent',
    payload: {
      inviteId: 'invite-1'
    },
    streamId
  });
  firstEvent.payload.inviteId = 'mutated';
  unsubscribe();
  publisher.publish({
    eventType: 'spectate_invite.accepted',
    payload: {
      inviteId: 'invite-2'
    },
    streamId
  });

  assert.equal(observedEvents.length, 1);
  assert.equal(observedEvents[0].payload.inviteId, 'invite-1');
  assert.equal(publisher.listPublishedEvents(streamId).length, 2);
  assert.equal(publishSpectateInviteEvent({
    eventType: 'spectate_invite.sent',
    matchId: 'match-events',
    payload: {
      inviteId: 'invite-3'
    },
    spectateInviteEventsPublisher: null
  }), null);
  publisher.clear();
  assert.deepEqual(publisher.listPublishedEvents(streamId), []);

  const invite = createSpectateInviteRecord({
    createdAt: '2026-03-24T18:00:00.000Z',
    friendUserId: 'friend-one',
    inviteId: 'invite-notify',
    matchId: 'match-notify',
    senderUserId: 'host-one'
  });
  const notifier = createSpectateInviteNotifier({
    testControls: {
      spectateInviteDeliveryFailuresRemaining: 1
    }
  });
  assert.throws(
    () => notifier.notifyInvite({
      invite,
      presence: createSpectatorPresence({
        displayName: 'Fail First',
        isOnline: true,
        userId: 'friend-one'
      }),
      senderDisplayName: 'Host One'
    }),
    /SPECTATE_INVITE_DELIVERY_FAILED/
  );

  const queuedDelivery = notifier.notifyInvite({
    invite,
    presence: createSpectatorPresence({
      displayName: 'Offline Friend',
      isOnline: false,
      userId: 'friend-one'
    }),
    senderDisplayName: 'Host One'
  });
  assert.deepEqual(queuedDelivery, {
    deliveryChannel: 'push',
    deliveryStatus: 'queued'
  });

  const inAppDelivery = notifier.deliverQueuedInvite({
    invite: {
      ...invite,
      friendUserId: 'friend-two',
      inviteId: 'invite-queued'
    },
    presence: createSpectatorPresence({
      displayName: 'Push Disabled',
      isOnline: true,
      pushAvailable: false,
      userId: 'friend-two'
    }),
    senderDisplayName: 'Host Two'
  });
  assert.deepEqual(inAppDelivery, {
    deliveryChannel: 'in_app',
    deliveryStatus: 'delivered'
  });

  const mixedDelivery = notifier.notifyInvite({
    invite: {
      ...invite,
      friendUserId: 'friend-three',
      inviteId: 'invite-mixed'
    },
    presence: createSpectatorPresence({
      displayName: 'Online Friend',
      isOnline: true,
      userId: 'friend-three'
    }),
    senderDisplayName: 'Host Three'
  });
  assert.deepEqual(mixedDelivery, {
    deliveryChannel: 'mixed',
    deliveryStatus: 'delivered'
  });

  const queuedNotifications = notifier.listNotifications('friend-one');
  queuedNotifications[0].type = 'mutated';
  assert.equal(notifier.listNotifications('friend-one')[0].type, 'spectate_invite.queued');
  notifier.clear();
  assert.deepEqual(notifier.listNotifications('friend-one'), []);

  const metrics = createSpectateInviteMetrics();
  metrics.recordDelivery({
    deliveryStatus: 'queued',
    inviteId: 'invite-metrics',
    matchId: 'match-metrics',
    recordedAt: '2026-03-24T18:00:00.000Z'
  });
  metrics.recordJoinFailure({
    errorCode: 'REALTIME_CONNECT_FAILED',
    matchId: 'match-metrics',
    recordedAt: '2026-03-24T18:01:00.000Z',
    spectatorUserId: 'spectator-one'
  });
  metrics.recordQueueDepth({
    depth: 2,
    friendUserId: 'friend-one',
    recordedAt: '2026-03-24T18:02:00.000Z'
  });
  const snapshot = metrics.getSnapshot();
  snapshot.deliveries[0].inviteId = 'mutated';
  assert.equal(metrics.getSnapshot().deliveries[0].inviteId, 'invite-metrics');
  metrics.clear();
  assert.deepEqual(metrics.getSnapshot(), {
    deliveries: [],
    joinFailures: [],
    queueDepthReadings: []
  });

  const retryPolicy = createSpectateInviteRetryPolicy();
  assert.equal(
    retryPolicy.getAcceptanceTimeoutMilliseconds(),
    SPECTATE_INVITE_LIMITS.acceptanceTimeoutMilliseconds
  );
  assert.equal(
    retryPolicy.getDeliveryTimeoutMilliseconds(),
    SPECTATE_INVITE_LIMITS.deliveryTimeoutMilliseconds
  );
  assert.equal(
    retryPolicy.getRetryAfterSeconds(SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED),
    30
  );
  assert.equal(
    retryPolicy.getRetryAfterSeconds(SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED),
    30
  );
  assert.equal(
    retryPolicy.getRetryAfterSeconds(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST),
    null
  );
  assert.equal(retryPolicy.shouldRetry(SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED), true);
  assert.equal(retryPolicy.shouldRetry(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED), false);

  const stateFilter = createSpectateStateFilter();
  assert.equal(stateFilter.filterMatchState(null), null);
  const filteredState = stateFilter.filterMatchState(createMatch());
  assert.deepEqual(filteredState, {
    activeTurnParticipantId: 'participant-host',
    chainPlayerIds: ['8478402', '8478403'],
    currentPlayerId: '8478403',
    matchId: 'match-uc20-unit',
    participants: [
      {
        participantId: 'participant-host',
        role: 'registered_user'
      },
      {
        participantId: 'participant-teammate',
        role: 'registered_user'
      }
    ],
    status: 'active',
    turnId: 'turn-1',
    turnSequence: 1
  });
  assert.deepEqual(stateFilter.filterMatchState({
    matchId: 'match-empty',
    status: 'active'
  }), {
    activeTurnParticipantId: undefined,
    chainPlayerIds: [],
    currentPlayerId: undefined,
    matchId: 'match-empty',
    participants: [],
    status: 'active',
    turnId: undefined,
    turnSequence: undefined
  });

  const friendsPresenceService = createFriendsPresenceService({
    friendPresenceService: {
      getPresence(friendUserId) {
        if (friendUserId === 'missing-friend') {
          return null;
        }

        return {
          displayName: 'Specific Friend',
          lastSeenAt: '2026-03-24T17:55:00.000Z',
          onlineStatus: 'online',
          playerId: friendUserId,
          pushAvailable: false
        };
      },
      listFriends() {
        return [
          {
            displayName: 'Online Friend',
            lastSeenAt: '2026-03-24T17:55:00.000Z',
            onlineStatus: 'online',
            playerId: 'friend-online',
            pushAvailable: false
          },
          {
            displayName: 'Offline Friend',
            lastSeenAt: null,
            onlineStatus: 'offline',
            playerId: 'friend-offline'
          }
        ];
      }
    }
  });
  assert.equal(friendsPresenceService.getPresence('missing-friend'), null);
  assert.deepEqual(friendsPresenceService.getPresence('friend-specific'), {
    displayName: 'Specific Friend',
    isOnline: true,
    lastSeenAt: '2026-03-24T17:55:00.000Z',
    pushAvailable: false,
    userId: 'friend-specific'
  });
  assert.deepEqual(friendsPresenceService.listFriends('host-account'), [
    {
      displayName: 'Online Friend',
      isOnline: true,
      lastSeenAt: '2026-03-24T17:55:00.000Z',
      pushAvailable: false,
      userId: 'friend-online'
    },
    {
      displayName: 'Offline Friend',
      isOnline: false,
      lastSeenAt: null,
      pushAvailable: true,
      userId: 'friend-offline'
    }
  ]);
});

test('spectate invite repository and spectator input guard cover duplicate, update, lookup, and blocking branches', () => {
  const repository = createSpectateInviteRepository();
  const inviteOne = createSpectateInviteRecord({
    createdAt: '2026-03-24T18:00:00.000Z',
    friendUserId: 'friend-account',
    inviteId: 'invite-one',
    matchId: 'match-repository',
    senderUserId: 'host-account',
    updatedAt: '2026-03-24T18:00:00.000Z'
  });
  const inviteTwo = createSpectateInviteRecord({
    createdAt: '2026-03-24T18:01:00.000Z',
    deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
    friendUserId: 'friend-account',
    inviteId: 'invite-two',
    matchId: 'match-repository',
    senderUserId: 'host-account',
    status: SPECTATE_INVITE_STATUS.FAILED,
    updatedAt: '2026-03-24T18:02:00.000Z'
  });
  const activeSession = createSpectatorSessionRecord({
    connectedAt: '2026-03-24T18:03:00.000Z',
    matchId: 'match-repository',
    sessionId: 'spectator-active',
    spectatorUserId: 'friend-account',
    status: SPECTATOR_SESSION_STATUS.ACTIVE
  });
  const failedSession = createSpectatorSessionRecord({
    disconnectedAt: '2026-03-24T18:04:00.000Z',
    matchId: 'match-repository',
    sessionId: 'spectator-failed',
    spectatorUserId: 'friend-failed',
    status: SPECTATOR_SESSION_STATUS.FAILED
  });

  repository.createInvite(inviteOne);
  repository.createInvite(inviteTwo);
  assert.throws(
    () => repository.createInvite(inviteOne),
    /already exists/
  );

  const retrievedInvite = repository.getInvite('invite-one');
  retrievedInvite.status = 'mutated';
  assert.equal(repository.getInvite('invite-one').status, 'delivered');
  assert.equal(repository.findLatestInvite({
    friendUserId: 'friend-account',
    matchId: 'match-repository'
  }).inviteId, 'invite-two');
  assert.equal(repository.findLatestInvite({
    friendUserId: 'missing-friend',
    matchId: 'match-repository'
  }), null);
  assert.equal(repository.getSpectatorSession('missing-session'), null);

  repository.createSpectatorSession(activeSession);
  repository.createSpectatorSession(failedSession);
  assert.throws(
    () => repository.createSpectatorSession(activeSession),
    /already exists/
  );

  assert.equal(
    repository.findActiveSpectatorSession({
      matchId: 'match-repository',
      spectatorUserId: 'friend-account'
    }).sessionId,
    'spectator-active'
  );
  assert.equal(
    repository.findActiveSpectatorSession({
      matchId: 'match-repository',
      spectatorUserId: 'friend-failed'
    }),
    null
  );
  assert.equal(repository.listActiveSpectatorSessions('match-repository').length, 1);
  assert.equal(repository.listInvitesForFriend('friend-account').length, 2);
  assert.equal(repository.listMatchInvites('match-repository').length, 2);
  assert.equal(repository.listSpectatorSessions('match-repository').length, 2);

  assert.equal(repository.updateInvite('missing-invite', () => inviteOne), null);
  assert.equal(repository.updateInvite('invite-one', () => null), null);
  assert.equal(repository.updateSpectatorSession('missing-session', () => activeSession), null);
  assert.equal(repository.updateSpectatorSession('spectator-active', () => null), null);

  const updatedInvite = repository.updateInvite('invite-one', (currentInvite) => ({
    ...currentInvite,
    status: SPECTATE_INVITE_STATUS.ACCEPTED
  }));
  const updatedSession = repository.updateSpectatorSession('spectator-active', (currentSession) => ({
    ...currentSession,
    synchronizedAt: '2026-03-24T18:05:00.000Z'
  }));
  assert.equal(updatedInvite.status, 'accepted');
  assert.equal(updatedSession.synchronizedAt, '2026-03-24T18:05:00.000Z');

  const fallbackInvite = repository.createInvite({
    ...createSpectateInviteRecord({
      createdAt: '2026-03-24T18:06:00.000Z',
      friendUserId: 'friend-account',
      inviteId: 'invite-three',
      matchId: 'match-repository',
      senderUserId: 'host-account'
    }),
    updatedAt: undefined
  });
  assert.equal(fallbackInvite.updatedAt, undefined);
  assert.equal(repository.findLatestInvite({
    friendUserId: 'friend-account',
    matchId: 'match-repository'
  }).inviteId, 'invite-three');
  repository.createInvite({
    ...createSpectateInviteRecord({
      createdAt: '2026-03-24T18:07:00.000Z',
      friendUserId: 'friend-ordering',
      inviteId: 'invite-ordering-1',
      matchId: 'match-ordering',
      senderUserId: 'host-account'
    }),
    updatedAt: undefined
  });
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:08:00.000Z',
      friendUserId: 'friend-ordering',
      inviteId: 'invite-ordering-2',
      matchId: 'match-ordering',
      senderUserId: 'host-account',
      updatedAt: '2026-03-24T18:08:30.000Z'
    })
  );
  assert.equal(repository.findLatestInvite({
    friendUserId: 'friend-ordering',
    matchId: 'match-ordering'
  }).inviteId, 'invite-ordering-2');

  const defaultGuard = createSpectatorInputGuard({});
  assert.equal(defaultGuard.assertNotSpectator({
    actor: null,
    matchId: 'match-repository'
  }), null);
  assert.equal(defaultGuard.assertNotSpectator({
    actor: {
      accountId: 'host-account'
    },
    matchId: 'match-repository'
  }), null);

  const blockingGuard = createSpectatorInputGuard({
    spectateInviteRepository: repository
  });
  assert.throws(
    () => blockingGuard.assertNotSpectator({
      actor: {
        accountId: 'friend-account'
      },
      matchId: 'match-repository'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.SPECTATOR_INPUT_BLOCKED, 403)
  );

  repository.clear();
  assert.deepEqual(repository.listMatchInvites('match-repository'), []);
  assert.deepEqual(repository.listSpectatorSessions('match-repository'), []);
});

test('spectate invite RBAC guard rejects missing or unauthorized matches and clones successful authorization context', () => {
  const matches = new Map([
    ['match-active', createMatch({
      matchId: 'match-active'
    })],
    ['match-no-participants', createMatch({
      matchId: 'match-no-participants',
      participants: undefined
    })],
    ['match-ended', createMatch({
      matchId: 'match-ended',
      status: 'completed'
    })],
    ['match-disabled', createMatch({
      matchId: 'match-disabled',
      spectatorModeEnabled: false
    })]
  ]);
  const guard = createRbacGuard({
    matchRuntimeService: {
      getMatch(matchId) {
        return matches.get(matchId) ?? null;
      }
    }
  });

  assert.throws(
    () => guard.assertCanInviteToSpectate({
      matchId: 'match-missing',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.MATCH_NOT_FOUND, 404)
  );
  assert.throws(
    () => guard.assertCanInviteToSpectate({
      matchId: 'match-active',
      sessionAccountId: 'outsider-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.FORBIDDEN, 403)
  );
  assert.throws(
    () => guard.assertCanInviteToSpectate({
      matchId: 'match-no-participants',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.FORBIDDEN, 403)
  );
  assert.throws(
    () => guard.assertCanInviteToSpectate({
      matchId: 'match-ended',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED, 409)
  );
  assert.throws(
    () => guard.assertCanInviteToSpectate({
      matchId: 'match-disabled',
      sessionAccountId: 'host-account'
    }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.errorCode, SPECTATE_INVITE_ERROR_CODES.FORBIDDEN);
      assert.match(error.message, /disabled/i);
      return true;
    }
  );

  const authorization = guard.assertCanInviteToSpectate({
    matchId: 'match-active',
    sessionAccountId: 'host-account'
  });
  authorization.match.status = 'mutated';
  authorization.participant.role = 'mutated';
  assert.equal(matches.get('match-active').status, 'active');
  assert.equal(matches.get('match-active').participants[0].role, 'registered_user');
  assert.equal(authorization.permission, SPECTATE_INVITE_PERMISSION);
});

test('spectate realtime join service handles existing sessions, missing matches, ended matches, realtime failures, and successful sync', () => {
  const clock = createFakeClock('2026-03-24T18:00:00.000Z');
  const stateFilter = createSpectateStateFilter();
  const existingRepository = createSpectateInviteRepository();
  const metrics = createSpectateInviteMetrics();
  const existingSession = existingRepository.createSpectatorSession(
    createSpectatorSessionRecord({
      connectedAt: '2026-03-24T18:00:00.000Z',
      matchId: 'match-existing',
      sessionId: 'existing-session',
      spectatorUserId: 'existing-user',
      status: SPECTATOR_SESSION_STATUS.ACTIVE,
      synchronizedAt: '2026-03-24T18:00:00.000Z',
      synchronizedState: {
        matchId: 'match-existing',
        turnId: 'turn-existing'
      }
    })
  );
  const existingJoinService = createSpectateRealtimeJoinService({
    clock: {
      now: () => clock.now()
    },
    matchRuntimeService: {
      getMatch() {
        throw new Error('should not look up the match when an active session already exists');
      }
    },
    spectateInviteMetrics: metrics,
    spectateInviteRepository: existingRepository,
    spectateStateFilter: stateFilter
  });
  assert.deepEqual(existingJoinService.joinSpectator({
    matchId: 'match-existing',
    spectatorUserId: 'existing-user'
  }), {
    connected: true,
    spectatorSession: existingSession,
    synchronizedState: {
      matchId: 'match-existing',
      turnId: 'turn-existing'
    }
  });

  const failingRepository = createSpectateInviteRepository();
  const failingMetrics = createSpectateInviteMetrics();
  const realtimeFailureService = createSpectateRealtimeJoinService({
    clock: {
      now: () => clock.now()
    },
    matchRuntimeService: {
      getMatch(matchId) {
        if (matchId === 'match-missing') {
          return null;
        }

        if (matchId === 'match-ended') {
          return createMatch({
            matchId,
            status: 'completed'
          });
        }

        return createMatch({
          matchId: 'match-failing'
        });
      }
    },
    spectateInviteMetrics: failingMetrics,
    spectateInviteRepository: failingRepository,
    spectateStateFilter: stateFilter,
    testControls: {
      spectateInviteRealtimeFailuresRemaining: 1
    }
  });

  assert.throws(
    () => realtimeFailureService.joinSpectator({
      matchId: 'match-missing',
      spectatorUserId: 'spectator-one'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.MATCH_NOT_FOUND, 404)
  );
  assert.throws(
    () => realtimeFailureService.joinSpectator({
      matchId: 'match-ended',
      spectatorUserId: 'spectator-one'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED, 409)
  );
  assert.throws(
    () => realtimeFailureService.joinSpectator({
      matchId: 'match-failing',
      spectatorUserId: 'spectator-one'
    }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.errorCode, SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED);
      assert.equal(error.retryable, true);
      assert.equal(error.retryAfterSeconds, 30);
      return true;
    }
  );
  assert.equal(
    failingRepository.getSpectatorSession(
      failingRepository.listSpectatorSessions('match-failing')[0].sessionId
    ).status,
    'failed'
  );
  assert.equal(failingMetrics.getSnapshot().joinFailures.length, 1);

  const successRepository = createSpectateInviteRepository();
  const successMetrics = createSpectateInviteMetrics();
  const successJoinService = createSpectateRealtimeJoinService({
    clock: {
      now: () => clock.now()
    },
    matchRuntimeService: {
      getMatch() {
        return createMatch({
          matchId: 'match-success'
        });
      }
    },
    spectateInviteMetrics: successMetrics,
    spectateInviteRepository: successRepository,
    spectateStateFilter: stateFilter
  });

  const joinResult = successJoinService.joinSpectator({
    matchId: 'match-success',
    spectatorUserId: 'spectator-success'
  });
  assert.equal(joinResult.connected, true);
  assert.equal(joinResult.spectatorSession.status, 'active');
  assert.equal(joinResult.synchronizedState.matchId, 'match-success');
  assert.equal('validationDetails' in joinResult.synchronizedState, false);
  assert.equal(successMetrics.getSnapshot().joinFailures.length, 0);
});

test('spectate invite service lists actionable friends, expires stale invites, queues offline delivery, retries failed invites, and rejects invalid targets', () => {
  const clock = createFakeClock('2026-03-24T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const metrics = createSpectateInviteMetrics();
  const publisher = createSpectateInviteEventsPublisher();
  const notifier = createSpectateInviteNotifier({
    testControls: {
      spectateInviteDeliveryFailuresRemaining: 1
    }
  });
  const retryPolicy = createSpectateInviteRetryPolicy();
  const friends = [
    createSpectatorPresence({
      displayName: 'Available Friend',
      isOnline: true,
      userId: 'friend-available'
    }),
    createSpectatorPresence({
      displayName: 'Retry Friend',
      isOnline: true,
      userId: 'friend-retry'
    }),
    createSpectatorPresence({
      displayName: 'Queued Friend',
      isOnline: false,
      userId: 'friend-offline'
    }),
    createSpectatorPresence({
      displayName: 'Push Disabled Friend',
      isOnline: true,
      pushAvailable: false,
      userId: 'friend-inapp'
    }),
    createSpectatorPresence({
      displayName: 'Already Invited Friend',
      isOnline: true,
      userId: 'friend-invited'
    }),
    createSpectatorPresence({
      displayName: 'Already Spectating Friend',
      isOnline: true,
      userId: 'friend-spectating'
    }),
    createSpectatorPresence({
      displayName: 'Expired Invite Friend',
      isOnline: true,
      userId: 'friend-expired'
    })
  ];
  const rbacCalls = [];
  const service = createSpectateInviteService({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      listFriends(sessionAccountId) {
        assert.equal(sessionAccountId, 'host-account');
        return friends;
      }
    },
    rbacGuard: {
      assertCanInviteToSpectate(context) {
        rbacCalls.push(context);
        return {};
      }
    },
    spectateInviteEventsPublisher: publisher,
    spectateInviteMetrics: metrics,
    spectateInviteNotifier: notifier,
    spectateInviteRepository: repository,
    spectateInviteRetryPolicy: retryPolicy
  });

  const failedInvite = repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:30:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
      friendUserId: 'friend-retry',
      inviteId: 'invite-failed',
      matchId: 'match-service',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.FAILED,
      updatedAt: '2026-03-24T17:45:00.000Z'
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:35:00.000Z',
      friendUserId: 'friend-invited',
      inviteId: 'invite-active',
      matchId: 'match-service',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED,
      updatedAt: '2026-03-24T17:40:00.000Z'
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-23T15:00:00.000Z',
      expiresAt: '2026-03-24T17:59:00.000Z',
      friendUserId: 'friend-expired',
      inviteId: 'invite-expired',
      matchId: 'match-service',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED,
      updatedAt: '2026-03-23T15:00:00.000Z'
    })
  );
  repository.createSpectatorSession(
    createSpectatorSessionRecord({
      connectedAt: '2026-03-24T17:50:00.000Z',
      matchId: 'match-service',
      sessionId: 'spectator-existing',
      spectatorUserId: 'friend-spectating',
      status: SPECTATOR_SESSION_STATUS.ACTIVE
    })
  );

  const inviteableFriends = service.listInviteableFriends({
    matchId: 'match-service',
    sessionAccountId: 'host-account'
  });
  const friendStates = new Map(
    inviteableFriends.map((friend) => [friend.userId, friend])
  );
  assert.equal(friendStates.get('friend-available').inviteState, 'available');
  assert.equal(friendStates.get('friend-retry').inviteState, 'retry_available');
  assert.equal(friendStates.get('friend-invited').inviteState, 'already_invited');
  assert.equal(friendStates.get('friend-spectating').inviteState, 'already_spectating');
  assert.equal(friendStates.get('friend-expired').activeInviteStatus, null);
  assert.equal(repository.getInvite('invite-expired').status, 'expired');

  assert.throws(
    () => service.createInvites({
      friendUserIds: null,
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST, 400)
  );
  assert.throws(
    () => service.createInvites({
      friendUserIds: Array.from({ length: 21 }, (_, index) => `friend-${index}`),
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST, 400)
  );
  assert.throws(
    () => service.createInvites({
      friendUserIds: [42, '   '],
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST, 400)
  );
  assert.throws(
    () => service.createInvites({
      friendUserIds: ['missing-friend'],
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.errorCode, SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST);
      assert.match(error.message, /current list/i);
      return true;
    }
  );
  assert.throws(
    () => service.createInvites({
      friendUserIds: ['friend-spectating'],
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.ALREADY_SPECTATING, 409)
  );
  assert.throws(
    () => service.createInvites({
      friendUserIds: ['friend-invited'],
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.ALREADY_INVITED, 409)
  );

  assert.throws(
    () => service.createInvites({
      friendUserIds: ['friend-available'],
      matchId: 'match-service',
      sessionAccountId: 'host-account'
    }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.errorCode, SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED);
      assert.equal(error.retryAfterSeconds, 30);
      assert.equal(error.retryable, true);
      return true;
    }
  );
  assert.equal(
    repository.findLatestInvite({
      friendUserId: 'friend-available',
      matchId: 'match-service'
    }).status,
    'failed'
  );

  const queuedResult = service.createInvites({
    friendUserIds: ['friend-offline'],
    matchId: 'match-service',
    sessionAccountId: 'host-account'
  });
  assert.equal(queuedResult.invites[0].status, 'queued');
  assert.equal(queuedResult.invites[0].deliveryChannel, 'push');

  const inAppResult = service.createInvites({
    friendUserIds: ['friend-inapp'],
    matchId: 'match-service',
    sessionAccountId: 'host-account'
  });
  assert.equal(inAppResult.invites[0].deliveryChannel, 'in_app');
  assert.equal(inAppResult.invites[0].status, 'delivered');

  const retryResult = service.createInvites({
    friendUserIds: [' friend-retry ', 'friend-retry'],
    matchId: 'match-service',
    sessionAccountId: 'host-account'
  });
  assert.equal(retryResult.invites.length, 1);
  assert.equal(retryResult.invites[0].inviteId, failedInvite.inviteId);
  assert.equal(retryResult.invites[0].status, 'delivered');

  const offlineFailedInvite = repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
      friendUserId: 'friend-offline',
      inviteId: 'invite-offline-failed',
      matchId: 'match-service-retry-offline',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.FAILED,
      updatedAt: '2026-03-24T17:05:00.000Z'
    })
  );
  const offlineRetryService = createSpectateInviteService({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      listFriends() {
        return [
          createSpectatorPresence({
            displayName: 'Queued Retry Friend',
            isOnline: false,
            userId: 'friend-offline'
          })
        ];
      }
    },
    rbacGuard: {
      assertCanInviteToSpectate() {
        return {};
      }
    },
    spectateInviteEventsPublisher: publisher,
    spectateInviteMetrics: metrics,
    spectateInviteNotifier: createSpectateInviteNotifier(),
    spectateInviteRepository: repository,
    spectateInviteRetryPolicy: retryPolicy
  });
  const offlineRetryResult = offlineRetryService.createInvites({
    friendUserIds: ['friend-offline'],
    matchId: 'match-service-retry-offline',
    sessionAccountId: 'host-account'
  });
  assert.equal(offlineRetryResult.invites[0].inviteId, offlineFailedInvite.inviteId);
  assert.equal(offlineRetryResult.invites[0].status, 'queued');
  assert.equal(offlineRetryResult.invites[0].deliveryStatus, 'queued');

  const publishedEvents = publisher.listPublishedEvents(
    createSpectateInviteStreamId({
      matchId: 'match-service'
    })
  );
  assert.equal(
    publishedEvents.filter((event) => event.eventType === 'spectate_invite.rejected').length,
    2
  );
  assert.equal(
    publishedEvents.filter((event) => event.eventType === 'spectate_invite.sent').length >= 4,
    true
  );
  assert.equal(metrics.getSnapshot().queueDepthReadings.length >= 1, true);
  assert.equal(rbacCalls.length >= 7, true);
});

test('spectate invite queue worker expires stale queued invites and delivers online queued invites', () => {
  const clock = createFakeClock('2026-03-24T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const metrics = createSpectateInviteMetrics();
  const publisher = createSpectateInviteEventsPublisher();
  const notifier = createSpectateInviteNotifier();
  const worker = createSpectateInviteQueueWorker({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      getPresence(friendUserId) {
        if (friendUserId === 'offline-friend') {
          return createSpectatorPresence({
            displayName: 'Offline Friend',
            isOnline: false,
            userId: friendUserId
          });
        }

        return createSpectatorPresence({
          displayName: 'Online Friend',
          isOnline: true,
          userId: friendUserId
        });
      }
    },
    spectateInviteEventsPublisher: publisher,
    spectateInviteMetrics: metrics,
    spectateInviteNotifier: notifier,
    spectateInviteRepository: repository
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
      friendUserId: 'offline-friend',
      inviteId: 'invite-offline',
      matchId: 'match-queue',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.QUEUED
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
      expiresAt: '2026-03-24T17:59:00.000Z',
      friendUserId: 'online-friend',
      inviteId: 'invite-expired',
      matchId: 'match-queue',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.QUEUED
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:30:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
      friendUserId: 'online-friend',
      inviteId: 'invite-deliver',
      matchId: 'match-queue',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.QUEUED
    })
  );

  assert.deepEqual(worker.deliverQueuedInvites({
    friendUserId: 'offline-friend'
  }), []);

  const delivered = worker.deliverQueuedInvites({
    friendUserId: 'online-friend'
  });
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].status, 'delivered');
  assert.equal(repository.getInvite('invite-expired').status, 'expired');
  assert.equal(metrics.getSnapshot().queueDepthReadings.length, 2);
  assert.equal(metrics.getSnapshot().deliveries.length, 1);
  const publishedEvents = publisher.listPublishedEvents(
    createSpectateInviteStreamId({
      matchId: 'match-queue'
    })
  );
  assert.equal(
    publishedEvents.some((event) => event.eventType === 'spectate_invite.expired'),
    true
  );
  assert.equal(
    publishedEvents.some((event) => event.eventType === 'spectate_invite.sent'),
    true
  );
});

test('spectate invite queue worker falls back to the registered-player label when sender presence is unavailable', () => {
  const clock = createFakeClock('2026-03-24T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const metrics = createSpectateInviteMetrics();
  const publisher = createSpectateInviteEventsPublisher();
  const notifier = createSpectateInviteNotifier();
  const worker = createSpectateInviteQueueWorker({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      getPresence(friendUserId) {
        if (friendUserId === 'sender-account') {
          throw new Error('presence unavailable');
        }

        return createSpectatorPresence({
          displayName: 'Online Friend',
          isOnline: true,
          userId: friendUserId
        });
      }
    },
    spectateInviteEventsPublisher: publisher,
    spectateInviteMetrics: metrics,
    spectateInviteNotifier: notifier,
    spectateInviteRepository: repository
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T17:30:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
      friendUserId: 'online-friend',
      inviteId: 'invite-fallback',
      matchId: 'match-queue',
      senderUserId: 'sender-account',
      status: SPECTATE_INVITE_STATUS.QUEUED
    })
  );

  const delivered = worker.deliverQueuedInvites({
    friendUserId: 'online-friend'
  });

  assert.equal(delivered.length, 1);
  assert.equal(notifier.listNotifications('online-friend')[0].senderDisplayName, 'Registered player');
  assert.equal(metrics.getSnapshot().deliveries.length, 1);
  assert.equal(
    publisher.listPublishedEvents(createSpectateInviteStreamId({ matchId: 'match-queue' })).some(
      (event) => event.eventType === 'spectate_invite.sent'
    ),
    true
  );
});

test('spectate invite acceptance service covers not found, expiry, authorization, existing sessions, capacity, match end, realtime failures, and success', () => {
  const clock = createFakeClock('2026-03-24T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const metrics = createSpectateInviteMetrics();
  const publisher = createSpectateInviteEventsPublisher();
  const acceptedJoinCalls = [];
  const acceptanceService = createSpectateInviteAcceptanceService({
    clock: {
      now: () => clock.now()
    },
    matchRuntimeService: {
      getMatch(matchId) {
        switch (matchId) {
          case 'match-missing':
            return null;
          case 'match-ended':
            return createMatch({
              matchId,
              status: 'completed'
            });
          case 'match-capacity':
            return createMatch({
              matchId,
              maxSpectators: 0
            });
          default:
            return createMatch({
              matchId
            });
        }
      }
    },
    spectateInviteEventsPublisher: publisher,
    spectateInviteMetrics: metrics,
    spectateInviteRepository: repository,
    spectateRealtimeJoinService: {
      joinSpectator({ matchId, spectatorUserId }) {
        acceptedJoinCalls.push({
          matchId,
          spectatorUserId
        });
        if (matchId === 'match-realtime-fail') {
          throw createSpectateInviteError(
            SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED,
            {
              retryAfterSeconds: 30,
              retryable: true
            }
          );
        }

        return {
          connected: true
        };
      }
    }
  });

  const inviteNotFound = () => acceptanceService.acceptInvite({
    inviteId: 'missing-invite',
    matchId: 'match-success',
    sessionAccountId: 'friend-success'
  });
  assert.throws(inviteNotFound, expectApiError(SPECTATE_INVITE_ERROR_CODES.INVITE_NOT_FOUND, 404));

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-23T17:00:00.000Z',
      expiresAt: '2026-03-24T17:59:00.000Z',
      friendUserId: 'friend-expired',
      inviteId: 'invite-expired',
      matchId: 'match-success',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  assert.throws(
    () => acceptanceService.acceptInvite({
      inviteId: 'invite-expired',
      matchId: 'match-success',
      sessionAccountId: 'friend-expired'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.INVITE_EXPIRED, 409)
  );

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:00:00.000Z',
      friendUserId: 'friend-mismatch',
      inviteId: 'invite-mismatch',
      matchId: 'match-success',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  assert.throws(
    () => acceptanceService.acceptInvite({
      inviteId: 'invite-mismatch',
      matchId: 'match-success',
      sessionAccountId: 'other-user'
    }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.errorCode, SPECTATE_INVITE_ERROR_CODES.FORBIDDEN);
      assert.match(error.message, /invited friend/i);
      return true;
    }
  );

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:00:00.000Z',
      friendUserId: 'friend-existing',
      inviteId: 'invite-existing',
      matchId: 'match-success',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  repository.createSpectatorSession(
    createSpectatorSessionRecord({
      connectedAt: '2026-03-24T18:00:00.000Z',
      matchId: 'match-success',
      sessionId: 'session-existing',
      spectatorUserId: 'friend-existing',
      status: SPECTATOR_SESSION_STATUS.ACTIVE
    })
  );
  assert.deepEqual(acceptanceService.acceptInvite({
    inviteId: 'invite-existing',
    matchId: 'match-success',
    sessionAccountId: 'friend-existing'
  }), {
    connected: true,
    inviteId: 'invite-existing',
    matchId: 'match-success',
    spectatorUserId: 'friend-existing',
    status: 'accepted'
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:00:00.000Z',
      friendUserId: 'friend-ended',
      inviteId: 'invite-ended',
      matchId: 'match-ended',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  assert.throws(
    () => acceptanceService.acceptInvite({
      inviteId: 'invite-ended',
      matchId: 'match-ended',
      sessionAccountId: 'friend-ended'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED, 409)
  );

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:00:00.000Z',
      friendUserId: 'friend-capacity',
      inviteId: 'invite-capacity',
      matchId: 'match-capacity',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  for (let index = 0; index < SPECTATE_INVITE_LIMITS.maxSpectatorsPerMatch; index += 1) {
    repository.createSpectatorSession(
      createSpectatorSessionRecord({
        connectedAt: '2026-03-24T18:00:00.000Z',
        matchId: 'match-capacity',
        sessionId: `session-capacity-${index}`,
        spectatorUserId: `spectator-${index}`,
        status: SPECTATOR_SESSION_STATUS.ACTIVE
      })
    );
  }
  assert.throws(
    () => acceptanceService.acceptInvite({
      inviteId: 'invite-capacity',
      matchId: 'match-capacity',
      sessionAccountId: 'friend-capacity'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.CAPACITY_REACHED, 409)
  );

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:00:00.000Z',
      friendUserId: 'friend-failing',
      inviteId: 'invite-realtime',
      matchId: 'match-realtime-fail',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  assert.throws(
    () => acceptanceService.acceptInvite({
      inviteId: 'invite-realtime',
      matchId: 'match-realtime-fail',
      sessionAccountId: 'friend-failing'
    }),
    expectApiError(SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED, 409)
  );

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-24T18:00:00.000Z',
      friendUserId: 'friend-success',
      inviteId: 'invite-success',
      matchId: 'match-success',
      senderUserId: 'host-account',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  assert.deepEqual(acceptanceService.acceptInvite({
    inviteId: 'invite-success',
    matchId: 'match-success',
    sessionAccountId: 'friend-success'
  }), {
    connected: true,
    inviteId: 'invite-success',
    matchId: 'match-success',
    spectatorUserId: 'friend-success',
    status: 'accepted'
  });
  assert.equal(repository.getInvite('invite-success').status, 'accepted');
  assert.deepEqual(acceptedJoinCalls, [
    {
      matchId: 'match-realtime-fail',
      spectatorUserId: 'friend-failing'
    },
    {
      matchId: 'match-success',
      spectatorUserId: 'friend-success'
    }
  ]);

  const publishedEvents = publisher.listPublishedEvents(
    createSpectateInviteStreamId({
      matchId: 'match-success'
    })
  );
  assert.equal(
    publishedEvents.some((event) => event.eventType === 'spectate_invite.expired'),
    true
  );
  assert.equal(
    publishedEvents.some((event) => event.eventType === 'spectate_invite.accepted'),
    true
  );
  assert.equal(metrics.getSnapshot().joinFailures.length, 1);
});
