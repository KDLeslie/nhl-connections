/* Purpose: Cover UC-19 invite helper, repository, delivery, presence, and permission branches at unit level. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createLobbyParticipant } from '../../src/models/lobby.js';
import {
  createFriendPresence,
  createInviteDelivery,
  createLobbyInviteRecord,
  createReservationExpiry,
  FRIEND_PRESENCE_STATUS,
  INVITE_DELIVERY_CHANNEL,
  isInviteExpired,
  isReservationActive
} from '../../src/models/lobbyInvite.js';
import { createFriendPresenceService } from '../../src/services/friendPresenceService.js';
import { createInviteDeliveryService } from '../../src/services/inviteDeliveryService.js';
import { createLobbyCreateService } from '../../src/services/lobbyCreateService.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyIdService } from '../../src/services/lobbyIdService.js';
import { createLobbyInviteService } from '../../src/services/lobbyInviteService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import {
  createLobbyInviteEventsPublisher,
  createLobbyInviteStreamId
} from '../../src/services/realtime/lobbyInviteEvents.js';
import { createInviteCodeService } from '../../src/services/inviteCodeService.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';
import { seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { seedFriendship } from '../helpers/friends-fixtures.js';

async function createInviteServiceFixture(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-15T18:00:00.000Z');
  const { context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const suffix = options.suffix ?? 'uc19-fixture';
  const host = await seedRegisteredAccount(context, {
    suffix: `${suffix}-host`
  });
  const teammate = await seedRegisteredAccount(context, {
    suffix: `${suffix}-teammate`
  });
  const onlineFriend = await seedRegisteredAccount(context, {
    suffix: `${suffix}-online`
  });
  const offlineFriend = await seedRegisteredAccount(context, {
    suffix: `${suffix}-offline`
  });
  const availableFriend = await seedRegisteredAccount(context, {
    suffix: `${suffix}-available`
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: host.accountId,
    userIdB: teammate.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: host.accountId,
    userIdB: onlineFriend.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: host.accountId,
    userIdB: offlineFriend.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: host.accountId,
    userIdB: availableFriend.accountId
  });

  seedSession(context, {
    accountId: onlineFriend.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: `${suffix}-session-online`
  });

  const lobby = context.lobby.services.lobbyCreateService.createLobby({
    authenticatedSession: {
      accountId: host.accountId
    },
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    }
  });

  return {
    availableFriend,
    clock,
    context,
    host,
    inviteService: context.lobby.services.lobbyInviteService,
    lobby,
    offlineFriend,
    onlineFriend,
    repository: context.lobby.services.lobbyRepository,
    teammate
  };
}

test('invite models expose stable expiry, reservation, delivery, and presence helpers', () => {
  const invite = createLobbyInviteRecord({
    createdAt: '2026-03-15T18:00:00.000Z',
    friendPlayerId: 'account-friend',
    lobbyId: 'LOBBY-UNIT',
    senderPlayerId: 'account-host'
  });
  const delivery = createInviteDelivery({
    channel: INVITE_DELIVERY_CHANNEL.IN_APP,
    inviteId: invite.inviteId,
    lastAttemptAt: '2026-03-15T18:00:01.000Z',
    status: 'sent'
  });
  const presence = createFriendPresence({
    displayName: 'Friend',
    onlineStatus: FRIEND_PRESENCE_STATUS.ONLINE,
    playerId: 'account-friend'
  });

  assert.equal(delivery.channel, 'in_app');
  assert.equal(presence.displayName, 'Friend');
  assert.equal(isInviteExpired(invite, new Date('2026-03-15T18:00:01.000Z')), false);
  assert.equal(isInviteExpired(invite, new Date('2026-03-16T18:00:00.000Z')), true);

  const reservationExpiresAt = createReservationExpiry('2026-03-15T18:00:00.000Z');
  assert.equal(
    isReservationActive(
      {
        reservationExpiresAt
      },
      new Date('2026-03-15T18:01:59.000Z')
    ),
    true
  );
  assert.equal(
    isReservationActive(
      {
        reservationExpiresAt
      },
      new Date('2026-03-15T18:02:00.000Z')
    ),
    false
  );
});

test('invite realtime publisher replays events to subscribers and supports clear operations', () => {
  const publisher = createLobbyInviteEventsPublisher();
  const observedEvents = [];
  const streamId = createLobbyInviteStreamId({
    accountId: 'account-host'
  });
  const unsubscribe = publisher.subscribe(streamId, (event) => {
    observedEvents.push(event);
  });

  publisher.publish({
    eventType: 'lobby_invite.sent',
    payload: {
      friendId: 'account-friend',
      inviteId: 'invite-1',
      lobbyId: 'LOBBY-1'
    },
    streamId
  });
  unsubscribe();
  publisher.publish({
    eventType: 'lobby_invite.delivered',
    payload: {
      channel: 'in_app',
      friendId: 'account-friend',
      inviteId: 'invite-1'
    },
    streamId
  });

  assert.equal(observedEvents.length, 1);
  assert.equal(publisher.listPublishedEvents(streamId).length, 2);
  publisher.clear();
  assert.equal(publisher.listPublishedEvents(streamId).length, 0);
});

test('friend presence service lists online and offline friends and honors failure counters', async () => {
  const { context } = createTestApp({
    now: () => new Date('2026-03-15T18:00:00.000Z'),
    testControls: {
      lobbyInvitePresenceFailuresRemaining: 1
    }
  });
  const host = await seedRegisteredAccount(context, {
    suffix: 'presence-host'
  });
  const onlineFriend = await seedRegisteredAccount(context, {
    suffix: 'presence-online'
  });
  const offlineFriend = await seedRegisteredAccount(context, {
    suffix: 'presence-offline'
  });
  seedFriendship(context, {
    createdAt: '2026-03-15T18:00:00.000Z',
    userIdA: host.accountId,
    userIdB: onlineFriend.accountId
  });
  seedFriendship(context, {
    createdAt: '2026-03-15T18:00:00.000Z',
    userIdA: host.accountId,
    userIdB: offlineFriend.accountId
  });
  seedSession(context, {
    accountId: onlineFriend.accountId,
    createdAt: '2026-03-15T18:00:00.000Z',
    sessionId: 'session-presence-online'
  });

  const service = createFriendPresenceService({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    playerAccountModel: context.models.playerAccountModel,
    testControls: {
      lobbyInvitePresenceFailuresRemaining: 1
    }
  });

  assert.throws(() => {
    service.listFriends(host.accountId);
  }, /FRIEND_PRESENCE_UNAVAILABLE/);

  const friends = service.listFriends(host.accountId);
  assert.equal(friends.length >= 2, true);
  assert.equal(
    friends.find((friend) => friend.playerId === onlineFriend.accountId).onlineStatus,
    'online'
  );
  assert.equal(
    friends.find((friend) => friend.playerId === offlineFriend.accountId).onlineStatus,
    'offline'
  );
  assert.equal(service.getPresence('missing-account'), null);
});

test('invite delivery service queues offline invites, records delivery failures, and preserves retry attempt counts', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const repository = createLobbyRepository();
  const publisher = createLobbyInviteEventsPublisher();
  const deliveryService = createInviteDeliveryService({
    clock: {
      now: () => clock.now()
    },
    lobbyInviteEventsPublisher: publisher,
    lobbyRepository: repository,
    testControls: {
      lobbyInviteDeliveryFailuresRemaining: 1
    }
  });

  const invite = repository.createInvite(
    createLobbyInviteRecord({
      createdAt: clock.now().toISOString(),
      friendPlayerId: 'account-friend',
      lobbyId: 'LOBBY-DELIVERY',
      senderPlayerId: 'account-host'
    })
  );

  const queuedInvite = deliveryService.deliverInvite({
    invite,
    presence: createFriendPresence({
      displayName: 'Offline Friend',
      onlineStatus: 'offline',
      playerId: 'account-friend'
    })
  });
  const failedInvite = deliveryService.deliverInvite({
    invite: queuedInvite,
    presence: createFriendPresence({
      displayName: 'Online Friend',
      onlineStatus: 'online',
      playerId: 'account-friend'
    })
  });
  const deliveredInvite = deliveryService.deliverInvite({
    invite: failedInvite,
    presence: createFriendPresence({
      displayName: 'Online Friend',
      onlineStatus: 'online',
      playerId: 'account-friend'
    })
  });

  assert.equal(queuedInvite.status, 'pending');
  assert.equal(failedInvite.status, 'failed');
  assert.equal(deliveredInvite.status, 'delivered');
  assert.equal(repository.createInvite(invite), null);
  assert.equal(repository.getInvite(invite.inviteId).deliveries.length, 6);
  assert.equal(
    repository.findLatestInviteForFriend({
      friendPlayerId: 'account-friend',
      lobbyId: 'LOBBY-DELIVERY'
    }).inviteId,
    invite.inviteId
  );
});

test('lobby invite service allows invite-enabled teammates and rejects unauthorized or invalid requests', async () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const repository = createLobbyRepository();
  const errorCatalog = createLobbyErrorCatalog();
  const inviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      return 'INVITEUC19';
    }
  });
  const lobbyEventsPublisher = {
    publish() {}
  };
  const lobbyInviteEventsPublisher = createLobbyInviteEventsPublisher();
  const { context } = createTestApp({
    now: () => clock.now()
  });
  const host = await seedRegisteredAccount(context, {
    suffix: 'uc19-unit-host'
  });
  const teammate = await seedRegisteredAccount(context, {
    suffix: 'uc19-unit-teammate'
  });
  const friend = await seedRegisteredAccount(context, {
    suffix: 'uc19-unit-friend'
  });
  const bystander = await seedRegisteredAccount(context, {
    suffix: 'uc19-unit-bystander'
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: host.accountId,
    userIdB: teammate.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: host.accountId,
    userIdB: friend.accountId
  });
  seedFriendship(context, {
    createdAt: clock.now().toISOString(),
    userIdA: teammate.accountId,
    userIdB: friend.accountId
  });
  seedSession(context, {
    accountId: friend.accountId,
    createdAt: clock.now().toISOString(),
    sessionId: 'session-uc19-unit-friend'
  });

  const createService = createLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyIdService: createLobbyIdService({
      generateValue() {
        return 'LOBBY-UC19-UNIT';
      }
    }),
    lobbyRepository: repository
  });
  const createdLobby = createService.createLobby({
    authenticatedSession: {
      accountId: host.accountId
    },
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    }
  });
  repository.updateLobby(createdLobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    participants: currentLobby.participants.concat(
      createLobbyParticipant({
        accountId: teammate.accountId,
        canInvite: true,
        joinedAt: clock.now().toISOString(),
        participantId: 'participant-teammate',
        playerLabel: teammate.username,
        role: 'invited'
      })
    )
  }));

  const friendPresenceService = createFriendPresenceService({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    playerAccountModel: context.models.playerAccountModel
  });
  const inviteDeliveryService = createInviteDeliveryService({
    clock: {
      now: () => clock.now()
    },
    lobbyInviteEventsPublisher,
    lobbyRepository: repository
  });
  const inviteService = createLobbyInviteService({
    friendPresenceService,
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    inviteDeliveryService,
    lobbyEventsPublisher,
    lobbyInviteEventsPublisher,
    lobbyRepository: repository
  });

  const teammateInvite = inviteService.createInvites({
    friendIds: [friend.accountId],
    lobbyId: createdLobby.lobbyId,
    sessionAccountId: teammate.accountId
  });

  assert.equal(teammateInvite.invites.length, 1);
  assert.equal(teammateInvite.invites[0].status, 'delivered');

  assert.throws(
    () => {
      inviteService.createInvites({
        friendIds: [friend.accountId],
        lobbyId: createdLobby.lobbyId,
        sessionAccountId: bystander.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.errorCode === 'INVITE_PERMISSION_REQUIRED'
  );

  assert.throws(
    () => {
      inviteService.createInvites({
        friendIds: [teammate.accountId, teammate.accountId],
        lobbyId: createdLobby.lobbyId,
        sessionAccountId: host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.errorCode === 'INVALID_INVITE_REQUEST'
  );
});

test('invite delivery service supports in-app-only delivery when realtime publishing is unavailable', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const repository = createLobbyRepository();
  const deliveryService = createInviteDeliveryService({
    clock: {
      now: () => clock.now()
    },
    lobbyInviteEventsPublisher: null,
    lobbyRepository: repository
  });

  const invite = repository.createInvite(
    createLobbyInviteRecord({
      createdAt: clock.now().toISOString(),
      friendPlayerId: 'account-friend',
      lobbyId: 'LOBBY-INAPP',
      senderPlayerId: 'account-host'
    })
  );

  const deliveredInvite = deliveryService.deliverInvite({
    invite,
    presence: createFriendPresence({
      displayName: 'No Push Friend',
      onlineStatus: 'online',
      playerId: 'account-friend',
      pushAvailable: false
    })
  });

  assert.equal(deliveredInvite.status, 'delivered');
  assert.equal(deliveredInvite.deliveries.length, 1);
  assert.equal(deliveredInvite.deliveries[0].channel, 'in_app');
});

test('lobby repository returns null when updating an invite that does not exist', () => {
  const repository = createLobbyRepository();
  repository.createInvite({
    createdAt: '2026-03-15T18:00:00.000Z',
    friendPlayerId: 'account-friend',
    inviteId: 'invite-no-deliveries',
    lobbyId: 'LOBBY-RAW',
    senderPlayerId: 'account-host',
    status: 'pending'
  });

  assert.equal(
    repository.updateInvite('missing-invite', (currentInvite) => currentInvite),
    null
  );
  assert.equal(repository.getInvite('missing-invite'), null);
  assert.deepEqual(repository.getInvite('invite-no-deliveries').deliveries, []);
});

test('lobby invite service covers dependency guards, duplicate invite detection, and unresolved friends', async () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const errorCatalog = createLobbyErrorCatalog();
  const inviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      return 'DEPENDENCY';
    }
  });
  const missingDependencyService = createLobbyInviteService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository: createLobbyRepository()
  });

  assert.throws(() => {
    missingDependencyService.listFriends({
      lobbyId: 'LOBBY-MISSING',
      sessionAccountId: 'account-host'
    });
  }, /friend-flow dependencies/);

  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-duplicate-paths'
  });
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    participants: currentLobby.participants.concat(
      createLobbyParticipant({
        accountId: fixture.teammate.accountId,
        joinedAt: fixture.clock.now().toISOString(),
        participantId: 'participant-in-lobby',
        playerLabel: fixture.teammate.username,
        role: 'invited'
      })
    )
  }));

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  assert.throws(
    () => {
      fixture.inviteService.createInvites({
        friendIds: [],
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.errorCode === 'INVALID_INVITE_REQUEST'
  );

  assert.throws(
    () => {
      fixture.inviteService.createInvites({
        friendIds: [fixture.onlineFriend.accountId],
        lobbyId: 'LOBBY-MISSING',
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 404 &&
      error.errorCode === 'LOBBY_NOT_FOUND'
  );

  assert.throws(
    () => {
      fixture.inviteService.createInvites({
        friendIds: [fixture.onlineFriend.accountId],
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.errorCode === 'FRIEND_ALREADY_INVITED'
  );

  assert.throws(
    () => {
      fixture.inviteService.createInvites({
        friendIds: [fixture.teammate.accountId],
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.errorCode === 'FRIEND_ALREADY_IN_LOBBY'
  );

  assert.throws(
    () => {
      fixture.inviteService.createInvites({
        friendIds: [fixture.host.accountId],
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.errorCode === 'INVALID_INVITE_REQUEST'
  );

  assert.throws(
    () => {
      fixture.inviteService.createInvites({
        friendIds: ['missing-account'],
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.errorCode === 'INVALID_INVITE_REQUEST'
  );

  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.availableFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  assert.throws(
    () => {
      fixture.inviteService.acceptInvite({
        inviteId: 'invite-missing',
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.availableFriend.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 404 &&
      error.errorCode === 'INVITE_NOT_FOUND'
  );

  assert.throws(
    () => {
      fixture.inviteService.acceptInvite({
        inviteId: invite.inviteId,
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.host.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.errorCode === 'INVITE_PERMISSION_REQUIRED'
  );
});

test('lobby invite service maps friend-list states for available, invited, retryable, and in-lobby players', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-friend-states'
  });

  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    participants: currentLobby.participants.concat(
      createLobbyParticipant({
        accountId: fixture.teammate.accountId,
        joinedAt: fixture.clock.now().toISOString(),
        participantId: 'participant-teammate-state',
        playerLabel: fixture.teammate.username,
        role: 'invited'
      })
    )
  }));
  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.offlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'failed'
    })
  );

  const friends = fixture.inviteService.listFriends({
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: fixture.host.accountId
  });
  const friendById = new Map(friends.map((friend) => [friend.playerId, friend]));

  assert.equal(friendById.get(fixture.teammate.accountId).inviteState, 'already_in_lobby');
  assert.equal(friendById.get(fixture.onlineFriend.accountId).inviteState, 'already_invited');
  assert.equal(friendById.get(fixture.onlineFriend.accountId).activeInviteStatus, 'delivered');
  assert.equal(friendById.get(fixture.offlineFriend.accountId).inviteState, 'retry_available');
  assert.equal(friendById.get(fixture.offlineFriend.accountId).activeInviteStatus, 'failed');
  assert.equal(friendById.get(fixture.availableFriend.accountId).inviteState, 'available');
  assert.equal(friendById.get(fixture.availableFriend.accountId).activeInviteStatus, null);
});

test('lobby invite service lists actionable received invites with current invite-link metadata', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-invites'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      message: 'Come play',
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.createInvite(
    createLobbyInviteRecord({
      acceptedAt: fixture.clock.now().toISOString(),
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.offlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      reservationExpiresAt: createReservationExpiry(fixture.clock.now().toISOString()),
      senderPlayerId: fixture.host.accountId,
      status: 'accepted'
    })
  );

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.equal(invites.length, 1);
  assert.equal(invites[0].inviteCode, fixture.repository.getLobby(fixture.lobby.lobbyId).inviteCode);
  assert.equal(invites[0].inviterDisplayName, fixture.host.username);
  assert.equal(invites[0].message, 'Come play');
  assert.equal(invites[0].opensAsSpectator, false);
  assert.equal(invites[0].status, 'delivered');
});

test('lobby invite service marks live-match inbox entries as spectator opens when late player joins are closed', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-spectator-open'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      message: 'Watch the finish',
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    matchStartedAt: fixture.clock.now().toISOString(),
    status: 'active'
  }));

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.equal(invites.length, 1);
  assert.equal(invites[0].opensAsSpectator, true);
});

test('lobby invite service keeps live-match inbox entries in player mode when late joins are allowed and space remains', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-late-join-player'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    allowLateJoin: true,
    matchStartedAt: fixture.clock.now().toISOString(),
    status: 'active'
  }));

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.equal(invites.length, 1);
  assert.equal(invites[0].opensAsSpectator, false);
});

test('lobby invite service keeps only the newest received invite for a lobby inbox entry', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-latest'
  });

  const olderInvite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: '2026-03-15T18:00:00.000Z',
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'pending'
    })
  );
  const newerInvite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: '2026-03-15T18:01:00.000Z',
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.equal(invites.length, 1);
  assert.equal(invites[0].inviteId, newerInvite.inviteId);
  assert.notEqual(invites[0].inviteId, olderInvite.inviteId);
});

test('lobby invite service omits received invites when the invitee is already in the lobby', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-already-joined'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.addParticipant({
    accountId: fixture.onlineFriend.accountId,
    joinedAt: fixture.clock.now().toISOString(),
    lobbyId: fixture.lobby.lobbyId,
    participantId: 'participant-online-friend',
    playerLabel: fixture.onlineFriend.username,
    role: 'invited'
  });

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.deepEqual(invites, []);
});

test('lobby invite service omits failed and expired received invites from the inbox', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-filtered-status'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'failed'
    })
  );
  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: '2026-03-14T18:00:00.000Z',
      expiresAt: '2026-03-14T19:00:00.000Z',
      friendPlayerId: fixture.offlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'pending'
    })
  );

  const failedInvites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });
  const expiredInvites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.offlineFriend.accountId
  });

  assert.deepEqual(failedInvites, []);
  assert.deepEqual(expiredInvites, []);
});

test('lobby invite service omits received invites that reference a missing lobby', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-missing-lobby'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: 'LOBBY-MISSING',
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.deepEqual(invites, []);
});

test('lobby invite service omits received invites when the current lobby invite credential is inactive', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-inactive-credential'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    inviteCredentials: currentLobby.inviteCredentials.map((credential) => ({
      ...credential,
      status: 'invalidated'
    }))
  }));

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.deepEqual(invites, []);
});

test('lobby invite service omits received invites when the current lobby invite credential is missing', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-missing-credential'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    inviteCredentials: []
  }));

  const invites = fixture.inviteService.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.deepEqual(invites, []);
});

test('lobby invite service falls back to the inviter account id when presence lookup fails for inbox display', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-display-fallback'
  });
  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  const service = createLobbyInviteService({
    friendPresenceService: {
      getPresence() {
        throw new Error('presence unavailable during inbox render');
      },
      listFriends(sessionAccountId) {
        return fixture.context.lobby.services.friendPresenceService.listFriends(sessionAccountId);
      }
    },
    clock: {
      now: () => fixture.clock.now()
    },
    errorCatalog: fixture.context.lobby.services.lobbyErrorCatalog,
    inviteCodeService: fixture.context.lobby.services.inviteCodeService,
    inviteDeliveryService: fixture.context.lobby.services.inviteDeliveryService,
    lobbyEventsPublisher: fixture.context.lobby.realtime.lobbyEventsPublisher,
    lobbyRepository: fixture.repository
  });

  const invites = service.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.equal(invites.length, 1);
  assert.equal(invites[0].inviterDisplayName, fixture.host.accountId);
});

test('lobby invite service falls back to the inviter account id when presence lookup returns no display name', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-received-display-nullish'
  });
  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  const service = createLobbyInviteService({
    friendPresenceService: {
      getPresence() {
        return null;
      },
      listFriends(sessionAccountId) {
        return fixture.context.lobby.services.friendPresenceService.listFriends(sessionAccountId);
      }
    },
    clock: {
      now: () => fixture.clock.now()
    },
    errorCatalog: fixture.context.lobby.services.lobbyErrorCatalog,
    inviteCodeService: fixture.context.lobby.services.inviteCodeService,
    inviteDeliveryService: fixture.context.lobby.services.inviteDeliveryService,
    lobbyEventsPublisher: fixture.context.lobby.realtime.lobbyEventsPublisher,
    lobbyRepository: fixture.repository
  });

  const invites = service.listReceivedInvites({
    sessionAccountId: fixture.onlineFriend.accountId
  });

  assert.equal(invites.length, 1);
  assert.equal(invites[0].inviterDisplayName, fixture.host.accountId);
});

test('lobby invite acceptance succeeds without invite realtime publishing and falls back to the account id when presence lookup fails', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-accept-fallback'
  });
  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  const service = createLobbyInviteService({
    friendPresenceService: {
      getPresence() {
        throw new Error('presence unavailable during join');
      },
      listFriends(sessionAccountId) {
        return fixture.context.lobby.services.friendPresenceService.listFriends(sessionAccountId);
      }
    },
    clock: {
      now: () => fixture.clock.now()
    },
    errorCatalog: fixture.context.lobby.services.lobbyErrorCatalog,
    inviteCodeService: fixture.context.lobby.services.inviteCodeService,
    inviteDeliveryService: fixture.context.lobby.services.inviteDeliveryService,
    lobbyEventsPublisher: fixture.context.lobby.realtime.lobbyEventsPublisher,
    lobbyRepository: fixture.repository
  });

  const acceptResult = service.acceptInvite({
    inviteId: invite.inviteId,
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: fixture.onlineFriend.accountId
  });
  const joinedParticipant = fixture.repository
    .getLobby(fixture.lobby.lobbyId)
    .participants.find((participant) => participant.accountId === fixture.onlineFriend.accountId);

  assert.equal(acceptResult.joinStatus, 'joined');
  assert.equal(joinedParticipant.playerLabel, fixture.onlineFriend.accountId);
});

test('lobby invite acceptance falls back to spectator mode when the live private match is already running', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-accept-spectator-fallback'
  });
  const teammateParticipantId = 'participant-teammate-spectator';
  fixture.repository.addParticipant({
    accountId: fixture.teammate.accountId,
    joinedAt: fixture.clock.now().toISOString(),
    lobbyId: fixture.lobby.lobbyId,
    participantId: teammateParticipantId,
    playerLabel: fixture.teammate.username,
    role: 'invited'
  });
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    connectedAt: fixture.clock.now().toISOString(),
    matchStartedAt: fixture.clock.now().toISOString(),
    status: 'active'
  }));
  fixture.context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: fixture.lobby.hostParticipantId,
    currentPlayerId: '8478402',
    matchId: fixture.lobby.lobbyId,
    participants: [
      {
        accountId: fixture.host.accountId,
        participantId: fixture.lobby.hostParticipantId,
        role: 'registered_user'
      },
      {
        accountId: fixture.teammate.accountId,
        participantId: teammateParticipantId,
        role: 'registered_user'
      }
    ],
    turnId: 'turn-4',
    turnSequence: 4
  });
  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  const acceptResult = fixture.inviteService.acceptInvite({
    inviteId: invite.inviteId,
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: fixture.onlineFriend.accountId
  });
  const spectatorSession = fixture.context.spectate.repositories.spectateInviteRepository
    .findActiveSpectatorSession({
      matchId: fixture.lobby.lobbyId,
      spectatorUserId: fixture.onlineFriend.accountId
    });

  assert.equal(acceptResult.joinStatus, 'spectating');
  assert.equal(acceptResult.matchId, fixture.lobby.lobbyId);
  assert.equal(acceptResult.spectatorState.turnId, 'turn-4');
  assert.equal(acceptResult.spectatorState.participants.length, 2);
  assert.equal(
    fixture.repository
      .getLobby(fixture.lobby.lobbyId)
      .participants.some((participant) => participant.accountId === fixture.onlineFriend.accountId),
    false
  );
  assert.equal(spectatorSession.spectatorUserId, fixture.onlineFriend.accountId);
});

test('lobby invite acceptance surfaces spectator realtime failures so the invitee can retry', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-accept-spectator-realtime-failure',
    testControls: {
      spectateInviteRealtimeFailuresRemaining: 1
    }
  });
  const teammateParticipantId = 'participant-teammate-spectator-retry';
  fixture.repository.addParticipant({
    accountId: fixture.teammate.accountId,
    joinedAt: fixture.clock.now().toISOString(),
    lobbyId: fixture.lobby.lobbyId,
    participantId: teammateParticipantId,
    playerLabel: fixture.teammate.username,
    role: 'invited'
  });
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    connectedAt: fixture.clock.now().toISOString(),
    matchStartedAt: fixture.clock.now().toISOString(),
    status: 'active'
  }));
  fixture.context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: fixture.lobby.hostParticipantId,
    currentPlayerId: '8478402',
    matchId: fixture.lobby.lobbyId,
    participants: [
      {
        accountId: fixture.host.accountId,
        participantId: fixture.lobby.hostParticipantId,
        role: 'registered_user'
      },
      {
        accountId: fixture.teammate.accountId,
        participantId: teammateParticipantId,
        role: 'registered_user'
      }
    ],
    turnId: 'turn-6',
    turnSequence: 6
  });
  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  assert.throws(
    () => {
      fixture.inviteService.acceptInvite({
        inviteId: invite.inviteId,
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.onlineFriend.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.errorCode === 'REALTIME_CONNECT_FAILED' &&
      error.retryable === true
  );
  assert.equal(fixture.repository.getInvite(invite.inviteId).status, 'delivered');
  assert.equal(
    fixture.context.spectate.repositories.spectateInviteRepository
      .listSpectatorSessions(fixture.lobby.lobbyId)
      .filter((session) => session.status === 'failed').length,
    1
  );
});

test('lobby invite acceptance falls back to the default realtime failure code when spectator join throws a generic error', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-accept-spectator-generic-error'
  });
  const teammateParticipantId = 'participant-teammate-spectator-generic-error';
  fixture.repository.addParticipant({
    accountId: fixture.teammate.accountId,
    joinedAt: fixture.clock.now().toISOString(),
    lobbyId: fixture.lobby.lobbyId,
    participantId: teammateParticipantId,
    playerLabel: fixture.teammate.username,
    role: 'invited'
  });
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    connectedAt: fixture.clock.now().toISOString(),
    matchStartedAt: fixture.clock.now().toISOString(),
    status: 'active'
  }));
  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  const service = createLobbyInviteService({
    friendPresenceService: fixture.context.lobby.services.friendPresenceService,
    clock: {
      now: () => fixture.clock.now()
    },
    errorCatalog: fixture.context.lobby.services.lobbyErrorCatalog,
    inviteCodeService: fixture.context.lobby.services.inviteCodeService,
    inviteDeliveryService: fixture.context.lobby.services.inviteDeliveryService,
    lobbyEventsPublisher: fixture.context.lobby.realtime.lobbyEventsPublisher,
    lobbyInviteEventsPublisher: fixture.context.lobby.realtime.lobbyInviteEventsPublisher,
    lobbyRepository: fixture.repository,
    spectateRealtimeJoinService: {
      joinSpectator() {
        throw new Error('spectator transport unavailable');
      }
    }
  });
  const friendStreamId = createLobbyInviteStreamId({
    accountId: fixture.onlineFriend.accountId
  });

  assert.throws(
    () => {
      service.acceptInvite({
        inviteId: invite.inviteId,
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.onlineFriend.accountId
      });
    },
    /spectator transport unavailable/
  );
  assert.equal(
    fixture.context.lobby.realtime.lobbyInviteEventsPublisher
      .listPublishedEvents(friendStreamId)
      .at(-1).payload.reason,
    'REALTIME_CONNECT_FAILED'
  );
});

test('lobby invite acceptance still rejects late joins when spectator services are unavailable', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-accept-late-join-denied-no-spectate'
  });
  fixture.repository.updateLobby(fixture.lobby.lobbyId, (currentLobby) => ({
    ...currentLobby,
    allowLateJoin: false,
    matchStartedAt: fixture.clock.now().toISOString(),
    status: 'active'
  }));
  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  const service = createLobbyInviteService({
    friendPresenceService: fixture.context.lobby.services.friendPresenceService,
    clock: {
      now: () => fixture.clock.now()
    },
    errorCatalog: fixture.context.lobby.services.lobbyErrorCatalog,
    inviteCodeService: fixture.context.lobby.services.inviteCodeService,
    inviteDeliveryService: fixture.context.lobby.services.inviteDeliveryService,
    lobbyEventsPublisher: fixture.context.lobby.realtime.lobbyEventsPublisher,
    lobbyInviteEventsPublisher: fixture.context.lobby.realtime.lobbyInviteEventsPublisher,
    lobbyRepository: fixture.repository,
    spectateRealtimeJoinService: null
  });

  assert.throws(
    () => {
      service.acceptInvite({
        inviteId: invite.inviteId,
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.onlineFriend.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.errorCode === 'LATE_JOIN_DENIED'
  );
});

test('expired invites are rejected before lobby join begins', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-expired-accept'
  });
  const expiredInvite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: '2026-03-14T18:00:00.000Z',
      expiresAt: '2026-03-14T19:00:00.000Z',
      friendPlayerId: fixture.availableFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'pending'
    })
  );

  assert.throws(
    () => {
      fixture.inviteService.acceptInvite({
        inviteId: expiredInvite.inviteId,
        lobbyId: fixture.lobby.lobbyId,
        sessionAccountId: fixture.availableFriend.accountId
      });
    },
    (error) =>
      error instanceof ApiError &&
      error.status === 410 &&
      error.errorCode === 'INVITE_EXPIRED'
  );
});

test('joined invitees do not consume reservation capacity when a later invite is accepted', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-reservation-filter'
  });
  const secondFriend = await seedRegisteredAccount(fixture.context, {
    suffix: 'uc19-reservation-filter-second'
  });
  seedFriendship(fixture.context, {
    createdAt: fixture.clock.now().toISOString(),
    userIdA: fixture.host.accountId,
    userIdB: secondFriend.accountId
  });
  seedSession(fixture.context, {
    accountId: secondFriend.accountId,
    createdAt: fixture.clock.now().toISOString(),
    sessionId: 'uc19-reservation-filter-second-session'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      acceptedAt: fixture.clock.now().toISOString(),
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      reservationExpiresAt: createReservationExpiry(fixture.clock.now().toISOString()),
      senderPlayerId: fixture.host.accountId,
      status: 'accepted'
    })
  );
  fixture.repository.addParticipant({
    accountId: fixture.onlineFriend.accountId,
    joinedAt: fixture.clock.now().toISOString(),
    lobbyId: fixture.lobby.lobbyId,
    participantId: 'participant-joined-invitee',
    playerLabel: fixture.onlineFriend.username,
    role: 'invited'
  });
  const secondInvite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: secondFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );

  const acceptResult = fixture.inviteService.acceptInvite({
    inviteId: secondInvite.inviteId,
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: secondFriend.accountId
  });

  assert.equal(acceptResult.joinStatus, 'joined');
  assert.equal(
    fixture.repository
      .getLobby(fixture.lobby.lobbyId)
      .participants.filter((participant) => !participant.removedAt).length,
    3
  );
});

test('already joined invitees receive a fallback reservation window when the invite was never accepted', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-existing-participant-fallback'
  });
  const invite = fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: fixture.clock.now().toISOString(),
      friendPlayerId: fixture.availableFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'delivered'
    })
  );
  fixture.repository.addParticipant({
    accountId: fixture.availableFriend.accountId,
    joinedAt: fixture.clock.now().toISOString(),
    lobbyId: fixture.lobby.lobbyId,
    participantId: 'participant-existing-invitee',
    playerLabel: fixture.availableFriend.username,
    role: 'invited'
  });

  const acceptResult = fixture.inviteService.acceptInvite({
    inviteId: invite.inviteId,
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: fixture.availableFriend.accountId
  });

  assert.equal(acceptResult.joinStatus, 'joined');
  assert.equal(typeof acceptResult.reservationExpiresAt, 'string');
  assert.equal(
    new Date(acceptResult.reservationExpiresAt).getTime() > fixture.clock.now().getTime(),
    true
  );
});

test('expired invites become replaceable and no longer appear as active friend-list statuses', async () => {
  const fixture = await createInviteServiceFixture({
    suffix: 'uc19-expired-retry'
  });

  fixture.repository.createInvite(
    createLobbyInviteRecord({
      createdAt: '2026-03-14T18:00:00.000Z',
      expiresAt: '2026-03-14T19:00:00.000Z',
      friendPlayerId: fixture.onlineFriend.accountId,
      lobbyId: fixture.lobby.lobbyId,
      senderPlayerId: fixture.host.accountId,
      status: 'pending'
    })
  );

  const friendsBeforeRetry = fixture.inviteService.listFriends({
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: fixture.host.accountId
  });
  const expiredFriendState = friendsBeforeRetry.find(
    (friend) => friend.playerId === fixture.onlineFriend.accountId
  );
  const retriedInvite = fixture.inviteService.createInvites({
    friendIds: [fixture.onlineFriend.accountId],
    lobbyId: fixture.lobby.lobbyId,
    sessionAccountId: fixture.host.accountId
  });

  assert.equal(expiredFriendState.inviteState, 'available');
  assert.equal(expiredFriendState.activeInviteStatus, null);
  assert.equal(retriedInvite.invites.length, 1);
  assert.equal(retriedInvite.invites[0].status, 'delivered');
  assert.equal(
    fixture.repository.listLobbyInvites(fixture.lobby.lobbyId).filter(
      (invite) => invite.friendPlayerId === fixture.onlineFriend.accountId
    ).length,
    2
  );
});
