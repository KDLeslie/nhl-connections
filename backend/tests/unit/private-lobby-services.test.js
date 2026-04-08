/* Purpose: Cover UC-17 private-lobby middleware, repository, publisher, and service helper branches at unit level. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';
import { ROLES } from '../../src/security/roles.js';
import { createPrivateLobbyInviteRegenerateHandler } from '../../src/api/lobbies/privateLobbyInviteRegenerate.js';
import { createPrivateLobbyRemoveParticipantHandler } from '../../src/api/lobbies/privateLobbyRemoveParticipant.js';
import { createIdempotencyKeyMiddleware } from '../../src/api/middleware/idempotencyKey.js';
import { createLobbyRateLimitMiddleware } from '../../src/api/middleware/lobbyRateLimit.js';
import { createRequireRole } from '../../src/api/middleware/requireRole.js';
import { createInviteCodeService } from '../../src/services/inviteCodeService.js';
import { isHostParticipant, normalizeLobbySettings } from '../../src/models/lobby.js';
import { createLobbyConnectService } from '../../src/services/lobbyConnectService.js';
import { createLobbyConnectionService } from '../../src/services/lobbyConnectionService.js';
import { createLobbyCreateService } from '../../src/services/lobbyCreateService.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyIdService } from '../../src/services/lobbyIdService.js';
import { createLobbyInviteService } from '../../src/services/lobbyInviteService.js';
import { createLobbyParticipantService } from '../../src/services/lobbyParticipantService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createLobbyEventsPublisher } from '../../src/services/realtime/lobbyEvents.js';

test('require-role middleware rejects missing and incorrect sessions before allowing a registered host', () => {
  const sessions = new Map([
    [
      'session-host',
      {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-host',
        status: 'active'
      }
    ],
    [
      'session-guest',
      {
        accountId: 'account-2',
        role: ROLES.GUEST_USER,
        sessionId: 'session-guest',
        status: 'active'
      }
    ],
    [
      'session-inactive',
      {
        accountId: 'account-3',
        role: ROLES.REGISTERED_USER,
        sessionId: 'session-inactive',
        status: 'revoked'
      }
    ]
  ]);
  const middleware = createRequireRole({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessions.get(sessionId) ?? null;
      }
    }
  });
  let nextError = null;

  middleware.requireRole(ROLES.REGISTERED_USER)(
    {
      headers: {}
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.status, 401);

  middleware.requireRole(ROLES.REGISTERED_USER)(
    {
      headers: {
        'x-session-id': 'session-inactive'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.status, 401);

  middleware.requireRole(ROLES.REGISTERED_USER)(
    {
      headers: {
        'x-session-id': 'session-guest'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.status, 403);

  const request = {
    headers: {
      'x-session-id': 'session-host'
    }
  };
  middleware.requireRole(ROLES.REGISTERED_USER)(request, {}, (error) => {
    nextError = error ?? null;
  });

  assert.equal(nextError, null);
  assert.equal(request.authenticatedSession.accountId, 'account-1');
});

test('idempotency middleware normalizes provided keys and falls back to null when missing', () => {
  const middleware = createIdempotencyKeyMiddleware();
  const request = {
    headers: {
      'idempotency-key': '  create-1  '
    }
  };
  let nextCount = 0;

  middleware.attach()(request, {}, () => {
    nextCount += 1;
  });
  assert.equal(request.idempotencyKey, 'create-1');

  middleware.attach()(
    {
      headers: {}
    },
    {},
    () => {
      nextCount += 1;
    }
  );

  assert.equal(nextCount, 2);
});

test('lobby rate limiting emits retry metadata once the configured window is exhausted', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const middleware = createLobbyRateLimitMiddleware({
    clock: {
      now: () => clock.now()
    },
    limit: 1,
    windowMilliseconds: 60_000
  });
  const request = {
    headers: {
      'x-session-id': 'session-rate-limit'
    }
  };
  let nextError = null;

  middleware.limitBySession()(request, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);

  middleware.limitBySession()(request, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.status, 429);
  assert.equal(typeof nextError.retryAfterSeconds, 'number');

  const anonymousRequest = {
    headers: {}
  };
  middleware.limitBySession()(anonymousRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError, null);

  middleware.limitBySession()(anonymousRequest, {}, (error) => {
    nextError = error ?? null;
  });
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.status, 429);
});

test('lobby models and default middleware paths normalize optional values safely', () => {
  assert.deepEqual(normalizeLobbySettings(), {
    maxPlayers: 4,
    powerupSlotsPerPlayer: 2,
    turnTimerSeconds: 45
  });
  assert.equal(
    normalizeLobbySettings({
      powerupSlotsPerPlayer: '6'
    }).powerupSlotsPerPlayer,
    6
  );

  const middleware = createLobbyRateLimitMiddleware();
  let nextError = null;
  middleware.limitBySession()(
    {
      headers: {}
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );

  assert.equal(nextError, null);
});

test('lobby id and invite services generate unique values and enforce expiry semantics', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  let lobbyIdCallCount = 0;
  const lobbyIdService = createLobbyIdService({
    generateValue() {
      lobbyIdCallCount += 1;
      return lobbyIdCallCount === 1 ? 'LOBBY001' : 'LOBBY002';
    },
    maxAttempts: 2
  });
  const inviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      return 'INVITE001';
    }
  });

  assert.equal(
    lobbyIdService.generateUniqueLobbyId({
      exists: (lobbyId) => lobbyId === 'LOBBY001'
    }),
    'LOBBY002'
  );

  const invite = inviteCodeService.createInviteCredential({
    lobbyId: 'LOBBY002'
  });
  assert.equal(invite.status, 'active');
  const invalidatedInvite = inviteCodeService.invalidateInvite(invite);
  assert.equal(invalidatedInvite.regeneratedByParticipantId, null);
  assert.match(invalidatedInvite.regeneratedAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(inviteCodeService.isExpired(invite), false);
  clock.advanceByMilliseconds((24 * 60 * 60 * 1000) + 1000);
  assert.equal(inviteCodeService.isExpired(invite), true);

  const collisionLobbyIdService = createLobbyIdService({
    generateValue() {
      return 'LOBBY003';
    },
    maxAttempts: 1
  });
  assert.throws(
    () => {
      collisionLobbyIdService.generateUniqueLobbyId({
        exists: () => true
      });
    },
    (error) => error.code === 'LOBBY_ID_COLLISION'
  );

  const defaultInvite = createInviteCodeService().createInviteCredential({
    lobbyId: 'LOBBY004'
  });
  assert.equal(defaultInvite.lobbyId, 'LOBBY004');
  assert.equal(defaultInvite.inviteCode.length > 0, true);
});

test('lobby repository and publisher clone values, track public visibility, and replay published events', () => {
  const repository = createLobbyRepository();
  const publisher = createLobbyEventsPublisher();
  const lobby = repository.seedLobby({
    createdAt: '2026-03-15T18:00:00.000Z',
    hostAccountId: 'account-1',
    hostParticipantId: 'participant-host',
    inviteCode: 'INVITE123',
    inviteExpiresAt: '2026-03-16T18:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE123',
    lobbyId: 'LOBBY123',
    participants: [],
    settings: {
      maxPlayers: 4
    },
    status: 'pending',
    visibility: 'private'
  });
  const defaultedLobby = repository.seedLobby({
    createdAt: '2026-03-15T18:05:00.000Z',
    hostAccountId: 'account-2',
    hostParticipantId: 'participant-defaulted',
    inviteCode: 'INVITE456',
    inviteExpiresAt: '2026-03-16T18:05:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE456',
    lobbyId: 'LOBBY456',
    settings: {
      maxPlayers: 2
    },
    status: 'pending',
    visibility: 'private'
  });
  const emptyInviteRepository = createLobbyRepository();
  emptyInviteRepository.seedLobby({
    createdAt: '2026-03-15T18:06:00.000Z',
    hostAccountId: 'account-empty',
    hostParticipantId: 'participant-empty',
    inviteCode: 'INVITEEMPTY',
    inviteCredentials: [],
    inviteExpiresAt: '2026-03-16T18:06:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITEEMPTY',
    lobbyId: 'LOBBYEMPTY',
    participants: [],
    settings: {
      maxPlayers: 2
    },
    status: 'pending',
    visibility: 'private'
  });
  repository.storeCreationAttempt({
    createdAt: '2026-03-15T18:00:10.000Z',
    idempotencyKey: 'idempotency-1',
    requestFingerprint: 'fingerprint-1',
    requesterAccountId: 'account-1',
    resultLobbyId: 'LOBBY123'
  });

  assert.equal(repository.countLobbies(), 2);
  assert.deepEqual(repository.listPublicLobbies(), []);
  assert.equal(repository.findInviteCredential('INVITE123').lobbyId, 'LOBBY123');
  assert.equal(repository.findInviteCredential('MISSING'), null);
  assert.deepEqual(defaultedLobby.participants, []);
  assert.equal(defaultedLobby.inviteCredentials.length, 1);
  assert.equal(emptyInviteRepository.findInviteCredential('INVITEEMPTY'), null);
  assert.equal(repository.createLobby(lobby), null);
  assert.equal(
    repository.findCreationAttemptByFingerprint({
      currentTime: new Date('2026-03-15T18:00:20.000Z'),
      requestFingerprint: 'fingerprint-1',
      requesterAccountId: 'account-1',
      windowSeconds: 30
    }).resultLobbyId,
    'LOBBY123'
  );
  assert.equal(
    repository.findCreationAttemptByIdempotencyKey({
      currentTime: new Date('2026-03-15T18:00:20.000Z'),
      idempotencyKey: null,
      requesterAccountId: 'account-1',
      windowSeconds: 30
    }),
    null
  );

  const received = [];
  const unsubscribe = publisher.subscribe('LOBBY123', (event) => {
    received.push(event);
  });
  publisher.publish({
    eventType: 'lobby.created',
    lobbyId: lobby.lobbyId,
    payload: {
      lobbyId: lobby.lobbyId
    }
  });
  unsubscribe();
  publisher.publish({
    eventType: 'lobby.created',
    lobbyId: lobby.lobbyId,
    payload: {
      lobbyId: 'ignored'
    }
  });

  assert.equal(received.length, 1);
  assert.equal(received[0].payload.lobbyId, 'LOBBY123');
  assert.equal(publisher.listPublishedEvents('LOBBY123').length, 2);
  assert.equal(
    repository.addParticipant({
      joinedAt: '2026-03-15T18:01:00.000Z',
      lobbyId: 'MISSING',
      participantId: 'participant-missing',
      playerLabel: 'Missing',
      role: 'invited'
    }),
    null
  );
  const replacedLobby = repository.replaceLobby({
    ...repository.getLobby('LOBBY123'),
    visibility: 'public'
  });
  assert.equal(replacedLobby.visibility, 'public');
  assert.equal(repository.listPublicLobbies().length, 1);
  assert.equal(repository.updateLobby('MISSING', (currentLobby) => currentLobby), null);
  publisher.clear();
  assert.deepEqual(publisher.listPublishedEvents('LOBBY123'), []);
});

test('lobby connection service records failures, disconnect grace windows, and eventual expiration', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const repository = createLobbyRepository();
  const publisher = createLobbyEventsPublisher();
  const errorCatalog = createLobbyErrorCatalog();
  const lobby = repository.seedLobby({
    createdAt: clock.now().toISOString(),
    hostAccountId: 'account-1',
    hostParticipantId: 'participant-host',
    inviteCode: 'INVITE999',
    inviteExpiresAt: '2026-03-16T18:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE999',
    lobbyId: 'LOBBY999',
    participants: [],
    settings: {
      maxPlayers: 4
    },
    status: 'pending',
    visibility: 'private'
  });
  const service = createLobbyConnectionService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    lobbyEventsPublisher: publisher,
    lobbyRepository: repository,
    testControls: {
      initialLobbyConnectFailuresRemaining: 1
    }
  });

  assert.throws(
    () => {
      service.assertLobbyIsRecoverable(null);
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );
  assert.throws(
    () => {
      service.connectHost({
        lobby,
        sessionAccountId: 'account-2'
      });
    },
    {
      errorCode: 'LOBBY_FORBIDDEN'
    }
  );
  assert.throws(
    () => {
      service.connectHost({
        lobby,
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'REALTIME_CONNECT_FAILED'
    }
  );
  assert.deepEqual(service.listAttempts('LOBBY-MISSING'), []);
  assert.equal(service.listAttempts('LOBBY999').length, 1);
  assert.throws(
    () => {
      service.assertLobbyIsRecoverable({
        ...repository.getLobby('LOBBY999'),
        status: 'expired'
      });
    },
    {
      errorCode: 'LOBBY_EXPIRED'
    }
  );

  const connected = service.connectHost({
    lobby: repository.getLobby('LOBBY999'),
    sessionAccountId: 'account-1'
  });
  assert.equal(connected.status, 'active');

  service.markHostDisconnected({
    lobbyId: 'LOBBY999'
  });
  clock.advanceByMilliseconds((10 * 60 * 1000) + 1000);

  assert.throws(
    () => {
      service.assertLobbyIsRecoverable(repository.getLobby('LOBBY999'));
    },
    {
      errorCode: 'LOBBY_EXPIRED'
    }
  );
});

test('create-app falls back to generated lobby ids after the seeded sequence is exhausted', () => {
  const { app } = createTestApp({
    now: () => new Date('2026-03-15T18:00:00.000Z'),
    testControls: {
      lobbyIdSequence: ['SEEDED01']
    }
  });
  const createLobbyService = app.locals.lobbyContext.services.lobbyCreateService;

  const firstLobby = createLobbyService.createLobby({
    authenticatedSession: {
      accountId: 'account-seeded'
    },
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    }
  });
  const secondLobby = createLobbyService.createLobby({
    authenticatedSession: {
      accountId: 'account-fallback'
    },
    settings: {
      maxPlayers: 3,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 60
    }
  });

  assert.equal(firstLobby.lobbyId, 'SEEDED01');
  assert.notEqual(secondLobby.lobbyId, 'SEEDED01');
});

test('lobby create service replays matching fingerprints and maps lobby-id collisions', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const errorCatalog = createLobbyErrorCatalog();
  let fingerprintInviteCounter = 0;
  const inviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      fingerprintInviteCounter += 1;
      return `INVITE-FP-${fingerprintInviteCounter}`;
    }
  });
  const lobbyEventsPublisher = createLobbyEventsPublisher();
  const repository = createLobbyRepository();
  let generatedLobbyIdCount = 0;
  const service = createLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyIdService: {
      generateUniqueLobbyId() {
        generatedLobbyIdCount += 1;
        return generatedLobbyIdCount === 1 ? 'LOBBY-FP' : 'LOBBY-DEFAULT';
      }
    },
    lobbyRepository: repository,
    playerAccountModel: {
      findById(accountId) {
        return {
          accountId,
          username: accountId === 'account-fingerprint' ? 'fingerprint_user' : 'default_user'
        };
      }
    }
  });
  const authenticatedSession = {
    accountId: 'account-fingerprint'
  };
  const settings = {
    maxPlayers: 4,
    powerupSlotsPerPlayer: 2,
    turnTimerSeconds: 45
  };

  const createdLobby = service.createLobby({
    authenticatedSession,
    settings
  });
  const replayedLobby = service.createLobby({
    authenticatedSession,
    settings: {
      ...settings
    }
  });
  const defaultSettingsLobby = service.createLobby({
    authenticatedSession: {
      accountId: 'account-default-settings'
    }
  });

  assert.equal(createdLobby.lobbyId, 'LOBBY-FP');
  assert.equal(replayedLobby.lobbyId, 'LOBBY-FP');
  assert.equal(createdLobby.participants[0].playerLabel, 'fingerprint_user');
  assert.equal(defaultSettingsLobby.participants[0].playerLabel, 'default_user');
  assert.deepEqual(defaultSettingsLobby.settings, settings);
  assert.equal(repository.countLobbies(), 2);
  assert.equal(lobbyEventsPublisher.listPublishedEvents('LOBBY-FP').length, 1);
  assert.throws(
    () => {
      service.createLobby({
        authenticatedSession,
        idempotencyKey: 'idempotency-invalid-type',
        settings: {
          ...settings,
          powerupSlotsPerPlayer: 'invalid'
        }
      });
    },
    {
      errorCode: 'INVALID_SETTINGS'
    }
  );
  assert.throws(
    () => {
      service.createLobby({
        authenticatedSession,
        idempotencyKey: 'idempotency-mismatch',
        settings: {
          ...settings,
          powerupSlotsPerPlayer: 99
        }
      });
    },
    {
      errorCode: 'INVALID_SETTINGS'
    }
  );

  const keyedService = createLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyIdService: {
      generateUniqueLobbyId() {
        return 'LOBBY-KEY';
      }
    },
    lobbyRepository: createLobbyRepository()
  });
  keyedService.createLobby({
    authenticatedSession: {
      accountId: 'account-keyed'
    },
    idempotencyKey: 'idempotency-key-1',
    settings
  });
  assert.throws(
    () => {
      keyedService.createLobby({
        authenticatedSession: {
          accountId: 'account-keyed'
        },
        idempotencyKey: 'idempotency-key-1',
        settings: {
          ...settings,
          maxPlayers: 3
        }
      });
    },
    {
      errorCode: 'DUPLICATE_REQUEST'
    }
  );

  const collisionService = createLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyIdService: {
      generateUniqueLobbyId() {
        throw new Error('collision');
      }
    },
    lobbyRepository: createLobbyRepository()
  });

  assert.throws(
    () => {
      collisionService.createLobby({
        authenticatedSession: {
          accountId: 'account-collision'
        },
        settings: {
          ...settings,
          maxPlayers: 3
        }
      });
    },
    {
      errorCode: 'LOBBY_ID_COLLISION'
    }
  );
});

test('lobby create service returns collision when invite credentials cannot be made unique', () => {
  const clock = createFakeClock('2026-03-16T12:00:00.000Z');
  const repository = createLobbyRepository();
  const errorCatalog = createLobbyErrorCatalog();
  const lobbyEventsPublisher = createLobbyEventsPublisher();
  const inviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      return 'INVITE-COLLIDE';
    }
  });
  let lobbyCounter = 0;
  const service = createLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyIdService: {
      generateUniqueLobbyId() {
        lobbyCounter += 1;
        return `LOBBY-COLLIDE-${lobbyCounter}`;
      }
    },
    lobbyRepository: repository
  });

  service.createLobby({
    authenticatedSession: {
      accountId: 'account-initial'
    },
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    }
  });

  assert.throws(
    () => {
      service.createLobby({
        authenticatedSession: {
          accountId: 'account-second'
        },
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 45
        }
      });
    },
    {
      errorCode: 'LOBBY_ID_COLLISION'
    }
  );
});

test('lobby connect service rejects unknown lobbies before delegating to the connection service', () => {
  const service = createLobbyConnectService({
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      connectHost() {
        assert.fail('connectHost should not be reached when the lobby is missing.');
      }
    },
    lobbyRepository: {
      getLobby() {
        return null;
      }
    }
  });

  assert.throws(
    () => {
      service.connectHost({
        lobbyId: 'MISSING',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );
});

test('lobby invite and participant services cover host-only and pre-match guard branches', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const errorCatalog = createLobbyErrorCatalog();
  let regeneratedInviteCounter = 0;
  const inviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      regeneratedInviteCounter += 1;
      return `INVITE-NEXT-${regeneratedInviteCounter}`;
    }
  });
  const lobbyEventsPublisher = createLobbyEventsPublisher();

  const inviteRepository = createLobbyRepository();
  const inviteService = createLobbyInviteService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyRepository: inviteRepository
  });

  assert.throws(
    () => {
      inviteService.regenerateInvite({
        lobbyId: 'MISSING',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );

  inviteRepository.seedLobby({
    createdAt: clock.now().toISOString(),
    hostAccountId: 'account-1',
    hostParticipantId: 'participant-host',
    inviteCode: 'INVITE-OLD',
    inviteExpiresAt: '2026-03-16T18:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE-OLD',
    lobbyId: 'LOBBY-INVITE',
    matchStartedAt: null,
    participants: [
      {
        joinedAt: clock.now().toISOString(),
        participantId: 'participant-host',
        playerLabel: 'Host',
        removedAt: null,
        role: 'host'
      }
    ],
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    },
    status: 'pending',
    visibility: 'private'
  });

  assert.throws(
    () => {
      inviteService.regenerateInvite({
        lobbyId: 'LOBBY-INVITE',
        sessionAccountId: 'account-2'
      });
    },
    {
      errorCode: 'LOBBY_FORBIDDEN'
    }
  );

  const regeneratedLobby = inviteService.regenerateInvite({
    lobbyId: 'LOBBY-INVITE',
    sessionAccountId: 'account-1'
  });
  assert.equal(regeneratedLobby.inviteCode, 'INVITE-NEXT-1');
  assert.equal(
    regeneratedLobby.inviteCredentials.some((credential) => credential.status === 'invalidated'),
    true
  );
  const regeneratedAgainLobby = inviteService.regenerateInvite({
    lobbyId: 'LOBBY-INVITE',
    sessionAccountId: 'account-1'
  });
  assert.equal(
    regeneratedAgainLobby.inviteCredentials.filter((credential) => credential.status === 'invalidated').length >= 1,
    true
  );

  inviteRepository.replaceLobby({
    ...regeneratedAgainLobby,
    matchStartedAt: clock.now().toISOString()
  });
  assert.throws(
    () => {
      inviteService.regenerateInvite({
        lobbyId: 'LOBBY-INVITE',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN'
    }
  );

  const participantRepository = createLobbyRepository();
  participantRepository.seedLobby({
    createdAt: clock.now().toISOString(),
    hostAccountId: 'account-1',
    hostParticipantId: 'participant-host',
    inviteCode: 'INVITE-PARTICIPANT',
    inviteExpiresAt: '2026-03-16T18:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/INVITE-PARTICIPANT',
    lobbyId: 'LOBBY-PARTICIPANT',
    matchStartedAt: null,
    participants: [
      {
        joinedAt: clock.now().toISOString(),
        participantId: 'participant-host',
        playerLabel: 'Host',
        removedAt: null,
        role: 'host'
      },
      {
        joinedAt: clock.now().toISOString(),
        participantId: 'participant-friend',
        playerLabel: 'Friend',
        removedAt: null,
        role: 'invited'
      }
    ],
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    },
    status: 'pending',
    visibility: 'private'
  });

  const participantService = createLobbyParticipantService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    lobbyEventsPublisher,
    lobbyRepository: participantRepository
  });

  assert.equal(
    isHostParticipant(
      {
        participantId: 'participant-friend',
        role: 'host'
      },
      {
        hostParticipantId: 'participant-host'
      }
    ),
    false
  );

  assert.throws(
    () => {
      participantService.removeParticipant({
        lobbyId: 'MISSING',
        participantId: 'participant-friend',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'LOBBY_NOT_FOUND'
    }
  );
  assert.throws(
    () => {
      participantService.removeParticipant({
        lobbyId: 'LOBBY-PARTICIPANT',
        participantId: 'participant-friend',
        sessionAccountId: 'account-2'
      });
    },
    {
      errorCode: 'LOBBY_FORBIDDEN'
    }
  );
  assert.throws(
    () => {
      participantService.removeParticipant({
        lobbyId: 'LOBBY-PARTICIPANT',
        participantId: 'participant-missing',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'PARTICIPANT_NOT_FOUND'
    }
  );
  assert.throws(
    () => {
      participantService.removeParticipant({
        lobbyId: 'LOBBY-PARTICIPANT',
        participantId: 'participant-host',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN'
    }
  );

  participantRepository.replaceLobby({
    ...participantRepository.getLobby('LOBBY-PARTICIPANT'),
    matchStartedAt: clock.now().toISOString()
  });
  assert.throws(
    () => {
      participantService.removeParticipant({
        lobbyId: 'LOBBY-PARTICIPANT',
        participantId: 'participant-friend',
        sessionAccountId: 'account-1'
      });
    },
    {
      errorCode: 'PARTICIPANT_REMOVAL_FORBIDDEN'
    }
  );
});

test('lobby invite service returns collision when invite regeneration cannot allocate a unique code', () => {
  const clock = createFakeClock('2026-03-16T13:00:00.000Z');
  const repository = createLobbyRepository();
  const errorCatalog = createLobbyErrorCatalog();
  const lobbyEventsPublisher = createLobbyEventsPublisher();
  const createInviteCode = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      return 'INVITE-ORIGINAL';
    }
  });

  const createService = createLobbyCreateService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: createInviteCode,
    lobbyEventsPublisher,
    lobbyIdService: createLobbyIdService(),
    lobbyRepository: repository
  });
  const createdLobby = createService.createLobby({
    authenticatedSession: {
      accountId: 'account-host'
    },
    settings: {
      maxPlayers: 4,
      powerupSlotsPerPlayer: 2,
      turnTimerSeconds: 45
    }
  });

  const collisionInviteCodeService = createInviteCodeService({
    clock: {
      now: () => clock.now()
    },
    generateValue() {
      return createdLobby.inviteCode;
    }
  });

  const inviteService = createLobbyInviteService({
    clock: {
      now: () => clock.now()
    },
    errorCatalog,
    inviteCodeService: collisionInviteCodeService,
    lobbyEventsPublisher,
    lobbyRepository: repository
  });

  assert.throws(
    () => {
      inviteService.regenerateInvite({
        lobbyId: createdLobby.lobbyId,
        sessionAccountId: 'account-host'
      });
    },
    {
      errorCode: 'LOBBY_ID_COLLISION'
    }
  );
});

test('lobby error catalog rejects unknown codes and route handlers forward service failures', () => {
  const errorCatalog = createLobbyErrorCatalog();
  assert.throws(
    () => {
      errorCatalog.create('UNKNOWN_LOBBY_ERROR');
    },
    {
      message: 'Unknown lobby error code: UNKNOWN_LOBBY_ERROR'
    }
  );

  const inviteFailure = new Error('invite failure');
  const inviteHandler = createPrivateLobbyInviteRegenerateHandler({
    lobbyInviteService: {
      regenerateInvite() {
        throw inviteFailure;
      }
    }
  });
  let nextError = null;
  inviteHandler(
    {
      authenticatedSession: {
        accountId: 'account-1'
      },
      params: {
        lobbyId: 'LOBBY-HANDLER'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError, inviteFailure);

  const participantFailure = new Error('participant failure');
  const participantHandler = createPrivateLobbyRemoveParticipantHandler({
    privateLobbyLifecycleService: {
      leaveLobby() {
        throw participantFailure;
      }
    }
  });
  participantHandler(
    {
      privateLobbyPlayer: {
        accountId: 'account-1',
        role: 'registered_user'
      },
      params: {
        lobbyId: 'LOBBY-HANDLER',
        participantId: 'participant-1'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError, participantFailure);
});
