/* Purpose: Close the remaining backend coverage gaps from test-coverage.txt without broadening feature behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { errorHandler } from '../../src/api/error-handler.js';
import { createDirectMessageController } from '../../src/api/directMessages/directMessageController.js';
import { createSpectateInviteRouter } from '../../src/api/spectate/spectateInviteRoutes.js';
import {
  createPublicLobbyParticipant,
  createPublicLobbyRecord
} from '../../src/models/publicLobby.js';
import { createOpponentUsageReviewRecord } from '../../src/models/matchPowerups/opponentUsageReviewRecord.js';
import { createReconnectOpponentUsageSummary } from '../../src/models/matchPowerups/reconnectOpponentUsageSummary.js';
import {
  createSpectateInviteRecord,
  SPECTATE_DELIVERY_CHANNEL,
  SPECTATE_DELIVERY_STATUS,
  SPECTATE_INVITE_STATUS
} from '../../src/models/SpectateInvite.js';
import {
  createNotificationPublisher,
  NOTIFICATION_EVENT_TYPES
} from '../../src/realtime/notificationPublisher.js';
import { createNotificationWebSocketServer } from '../../src/realtime/notificationWebSocketServer.js';
import { getAuthTotpConfig } from '../../src/config/authTotp.js';
import { hashMfaCode, verifyMfaCode } from '../../src/security/mfa-code-hasher.js';
import { ROLES } from '../../src/security/roles.js';
import { generateBase32Secret, generateTotpCode } from '../../src/security/totp.js';
import { createTotpSecretSealer } from '../../src/security/totpSecretSealer.js';
import { createDirectMessageRepository } from '../../src/services/directMessages/directMessageRepository.js';
import { createJoinAttemptService } from '../../src/services/joinAttemptService.js';
import { createLobbyErrorCatalog } from '../../src/services/lobbyErrorCatalog.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createMatchmakingService } from '../../src/services/matchmakingService.js';
import { createOpponentUsageReconnectService } from '../../src/services/matchPowerups/opponentUsageReconnectService.js';
import { createOpponentUsageReviewService } from '../../src/services/matchPowerups/opponentUsageReviewService.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';
import { createPublicLobbyEventsPublisher } from '../../src/services/realtime/publicLobbyEvents.js';
import { createRegistrationTransactionService } from '../../src/services/registration-transaction-service.js';
import { createSpectateInviteEventsPublisher } from '../../src/realtime/spectateInviteEvents.js';
import { createSpectateInviteNotifier } from '../../src/notifications/spectateInviteNotifier.js';
import { createSpectateInviteMetrics } from '../../src/services/spectate/spectateInviteMetrics.js';
import { createSpectateInviteRepository } from '../../src/services/spectate/spectateInviteRepository.js';
import { createSpectateInviteRetryPolicy } from '../../src/services/spectate/spectateInviteRetryPolicy.js';
import { createSpectateInviteService } from '../../src/services/spectate/spectateInviteService.js';
import { validateRegistrationInput } from '../../src/validation/registration-validator.js';
import { startTestServer } from '../helpers/http.js';
import { createFakeClock } from '../helpers/test-app.js';

function createFakeSocket({ destroyAfterWriteCount = null } = {}) {
  const handlers = new Map();
  const writes = [];
  let writeCount = 0;

  return {
    destroyed: false,
    writes,
    destroy() {
      this.destroyed = true;
    },
    emit(eventName, value) {
      handlers.get(eventName)?.(value);
    },
    on(eventName, handler) {
      handlers.set(eventName, handler);
    },
    write(chunk) {
      writes.push(chunk);
      writeCount += 1;
      if (Number.isInteger(destroyAfterWriteCount) && writeCount >= destroyAfterWriteCount) {
        this.destroyed = true;
      }
      return true;
    }
  };
}

function decodeFramePayload(frame) {
  const buffer = Buffer.isBuffer(frame) ? frame : Buffer.from(frame, 'utf8');
  const lengthTag = buffer[1] & 0x7f;
  let payloadOffset = 2;
  let payloadLength = lengthTag;

  if (lengthTag === 126) {
    payloadLength = buffer.readUInt16BE(2);
    payloadOffset = 4;
  } else if (lengthTag === 127) {
    payloadLength = Number(buffer.readBigUInt64BE(2));
    payloadOffset = 10;
  }

  return buffer.subarray(payloadOffset, payloadOffset + payloadLength).toString('utf8');
}

function createNotificationApp({
  notificationPublisher = null,
  session = {
    accountId: 'account-1',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-1',
    status: 'active'
  }
} = {}) {
  return {
    locals: {
      authContext: {
        models: {
          authenticatedSessionModel: {
            findById(sessionId) {
              return sessionId === session?.sessionId ? session : null;
            }
          }
        }
      },
      notificationContext: {
        realtime: {
          notificationPublisher
        }
      }
    }
  };
}

function createDefaultStatement({
  all = () => [],
  get = () => null,
  run = () => ({ changes: 0 })
} = {}) {
  return {
    all,
    get,
    run
  };
}

test('notification publisher clones payloads, caps replay history, multicasts, unsubscribes, and clears state', () => {
  const publisher = createNotificationPublisher();
  const receivedEvents = [];
  const unsubscribe = publisher.subscribe('account-1', (event) => {
    receivedEvents.push(event);
    event.payload.count = 999;
  });

  const published = publisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.DIRECT_MESSAGE_RECEIVED,
    payload: {
      count: 1
    },
    userId: 'account-1'
  });
  published.payload.count = 123;

  assert.equal(receivedEvents.length, 1);
  assert.equal(receivedEvents[0].payload.count, 999);
  assert.equal(publisher.getRecentEvents('account-1')[0].payload.count, 1);

  const fanout = publisher.publishToUsers({
    eventType: NOTIFICATION_EVENT_TYPES.FRIEND_REQUEST_RECEIVED,
    payload: {
      threadId: 'thread-1'
    },
    userIds: ['account-2', 'account-3']
  });
  assert.equal(fanout.length, 2);
  assert.equal(publisher.getRecentEvents('account-2').length, 1);
  assert.equal(publisher.getRecentEvents('missing-account').length, 0);

  for (let index = 0; index < 101; index += 1) {
    publisher.publish({
      eventType: NOTIFICATION_EVENT_TYPES.SPECTATE_INVITE_RECEIVED,
      payload: {
        index
      },
      userId: 'account-history'
    });
  }
  const replayEvents = publisher.getRecentEvents('account-history');
  assert.equal(replayEvents.length, 100);
  assert.equal(replayEvents[0].payload.index, 1);
  assert.equal(replayEvents[99].payload.index, 100);

  unsubscribe();
  publisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.LOBBY_INVITE_RECEIVED,
    payload: {
      ignored: true
    },
    userId: 'account-1'
  });
  assert.equal(receivedEvents.length, 1);

  publisher.clear();
  assert.deepEqual(publisher.getRecentEvents('account-1'), []);
});

test('notification websocket server handles wrong paths, invalid upgrades, unauthorized requests, and missing realtime configuration', async () => {
  const wrongPathSocket = createFakeSocket();
  const wrongPathServer = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher: createNotificationPublisher()
    })
  });
  assert.equal(
    await wrongPathServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          upgrade: 'websocket'
        },
        url: '/ws/other-path?sessionId=session-1'
      },
      wrongPathSocket
    ),
    false
  );
  assert.equal(wrongPathSocket.writes.length, 0);

  const invalidSocket = createFakeSocket();
  const invalidServer = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher: createNotificationPublisher()
    })
  });
  assert.equal(
    await invalidServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          upgrade: 'http'
        },
        url: '/ws/notifications?sessionId=session-1'
      },
      invalidSocket
    ),
    true
  );
  assert.equal(String(invalidSocket.writes[0]).includes('400 Invalid WebSocket upgrade request'), true);
  assert.equal(invalidSocket.destroyed, true);

  const unauthorizedSocket = createFakeSocket();
  const unauthorizedServer = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher: createNotificationPublisher(),
      session: null
    })
  });
  assert.equal(
    await unauthorizedServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'unauthorized-key',
          upgrade: 'websocket'
        },
        url: '/ws/notifications'
      },
      unauthorizedSocket
    ),
    true
  );
  assert.equal(String(unauthorizedSocket.writes[0]).includes('401 Unauthorized'), true);
  assert.equal(unauthorizedSocket.destroyed, true);

  const missingPublisherSocket = createFakeSocket();
  const missingPublisherServer = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher: null
    })
  });
  assert.equal(
    await missingPublisherServer.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'configured-key',
          upgrade: 'websocket'
        },
        url: '/ws/notifications?sessionId=session-1'
      },
      missingPublisherSocket
    ),
    true
  );
  assert.equal(
    missingPublisherSocket.writes.some((chunk) =>
      String(chunk).includes('500 Notification system not configured')
    ),
    true
  );
  assert.equal(missingPublisherSocket.destroyed, true);
});

test('notification websocket server rejects inactive and guest sessions during authentication', async () => {
  for (const session of [
    {
      accountId: 'account-ended',
      role: ROLES.REGISTERED_USER,
      sessionId: 'session-ended',
      status: 'ended'
    },
    {
      accountId: 'account-guest',
      role: ROLES.GUEST_USER,
      sessionId: 'session-guest',
      status: 'active'
    }
  ]) {
    const socket = createFakeSocket();
    const server = createNotificationWebSocketServer({
      app: createNotificationApp({
        notificationPublisher: createNotificationPublisher(),
        session
      })
    });

    assert.equal(
      await server.handleUpgrade(
        {
          headers: {
            host: 'localhost',
            'sec-websocket-key': 'auth-branch-key',
            upgrade: 'websocket'
          },
          url: `/ws/notifications?sessionId=${session.sessionId}`
        },
        socket
      ),
      true
    );
    assert.equal(String(socket.writes[0]).includes('401 Unauthorized'), true);
    assert.equal(socket.destroyed, true);
  }
});

test('notification websocket server uses default host and rejects missing upgrade headers and missing notification context', async () => {
  const invalidSocket = createFakeSocket();
  const invalidServer = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher: createNotificationPublisher()
    })
  });

  assert.equal(
    await invalidServer.handleUpgrade(
      {
        headers: {
          'sec-websocket-key': 'missing-upgrade-key'
        },
        url: '/ws/notifications?sessionId=session-1'
      },
      invalidSocket
    ),
    true
  );
  assert.equal(String(invalidSocket.writes[0]).includes('400 Invalid WebSocket upgrade request'), true);
  assert.equal(invalidSocket.destroyed, true);

  const defaultUrlSocket = createFakeSocket();
  assert.equal(
    await invalidServer.handleUpgrade(
      {
        headers: {},
        url: undefined
      },
      defaultUrlSocket
    ),
    false
  );
  assert.equal(defaultUrlSocket.writes.length, 0);

  const appWithoutNotificationContext = createNotificationApp({
    notificationPublisher: createNotificationPublisher()
  });
  delete appWithoutNotificationContext.locals.notificationContext;

  const missingContextSocket = createFakeSocket();
  const missingContextServer = createNotificationWebSocketServer({
    app: appWithoutNotificationContext
  });
  assert.equal(
    await missingContextServer.handleUpgrade(
      {
        headers: {
          'sec-websocket-key': 'missing-context-key',
          upgrade: 'websocket'
        },
        url: '/ws/notifications?sessionId=session-1'
      },
      missingContextSocket
    ),
    true
  );
  assert.equal(
    missingContextSocket.writes.some((chunk) =>
      String(chunk).includes('500 Notification system not configured')
    ),
    true
  );
  assert.equal(missingContextSocket.destroyed, true);
});

test('notification websocket server replays recent events with short, medium, and long frames and stops replay when the socket disconnects', async () => {
  const notificationPublisher = createNotificationPublisher();
  notificationPublisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.FRIEND_REQUEST_ACCEPTED,
    payload: {
      body: 'short'
    },
    userId: 'account-1'
  });
  notificationPublisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.SPECTATE_INVITE_RECEIVED,
    payload: {
      body: 'm'.repeat(200)
    },
    userId: 'account-1'
  });
  notificationPublisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.DIRECT_MESSAGE_RECEIVED,
    payload: {
      body: 'l'.repeat(70_000)
    },
    userId: 'account-1'
  });

  const socket = createFakeSocket();
  const server = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher
    })
  });

  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'success-key',
          upgrade: 'websocket'
        },
        url: '/ws/notifications/?sessionId=session-1'
      },
      socket
    ),
    true
  );

  assert.equal(String(socket.writes[0]).includes('101 Switching Protocols'), true);
  assert.equal(decodeFramePayload(socket.writes[1]).includes('"notification.friend_request.accepted"'), true);
  assert.equal(JSON.parse(decodeFramePayload(socket.writes[2])).payload.body.length, 200);
  assert.equal(JSON.parse(decodeFramePayload(socket.writes[3])).payload.body.length, 70_000);

  notificationPublisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.LOBBY_INVITE_RECEIVED,
    payload: {
      body: 'live'
    },
    userId: 'account-1'
  });
  assert.equal(JSON.parse(decodeFramePayload(socket.writes[4])).payload.body, 'live');

  socket.emit('close');
  socket.emit('error');
  notificationPublisher.publish({
    eventType: NOTIFICATION_EVENT_TYPES.FRIEND_REQUEST_DECLINED,
    payload: {
      body: 'after-close'
    },
    userId: 'account-1'
  });
  assert.equal(socket.writes.length, 5);

  const disconnectingSocket = createFakeSocket({
    destroyAfterWriteCount: 2
  });
  const replayStopServer = createNotificationWebSocketServer({
    app: createNotificationApp({
      notificationPublisher
    })
  });
  await replayStopServer.handleUpgrade(
    {
      headers: {
        host: 'localhost',
        'sec-websocket-key': 'replay-stop-key',
        upgrade: 'websocket'
      },
      url: '/ws/notifications?sessionId=session-1'
    },
    disconnectingSocket
  );
  assert.equal(disconnectingSocket.destroyed, true);
  assert.equal(disconnectingSocket.writes.length, 2);
});

test('mfa code hasher produces stable hashes and verifies matching and non-matching codes', () => {
  const codeHash = hashMfaCode('123456');

  assert.equal(codeHash, hashMfaCode('123456'));
  assert.equal(verifyMfaCode(codeHash, '123456'), true);
  assert.equal(verifyMfaCode(codeHash, '654321'), false);
});

test('direct-message controller forwards inbox loading failures to next()', () => {
  const controller = createDirectMessageController({
    directMessageModerationService: {
      getModerationEvent() {
        return null;
      }
    },
    directMessageService: {
      getThread() {
        return null;
      },
      hideThread() {},
      listInbox() {
        throw new Error('inbox failed');
      },
      sendMessage() {
        return null;
      }
    }
  });
  let forwardedError = null;

  controller.getInbox(
    {
      directMessageAccess: {
        session: {
          accountId: 'account-1'
        }
      },
      query: {
        limit: '100'
      }
    },
    {
      json() {
        throw new Error('response should not be sent');
      },
      status() {
        return this;
      }
    },
    (error) => {
      forwardedError = error;
    }
  );

  assert.equal(forwardedError?.message, 'inbox failed');
});

test('direct-message controller defaults the inbox limit when the query limit is invalid', () => {
  const inboxCalls = [];
  const controller = createDirectMessageController({
    directMessageModerationService: {
      getModerationEvent() {
        return null;
      }
    },
    directMessageService: {
      getThread() {
        return null;
      },
      hideThread() {},
      listInbox(input) {
        inboxCalls.push(input);
        return [];
      },
      sendMessage() {
        return null;
      }
    }
  });
  let responseBody = null;

  controller.getInbox(
    {
      directMessageAccess: {
        session: {
          accountId: 'account-1'
        }
      },
      query: {
        limit: '0'
      }
    },
    {
      json(body) {
        responseBody = body;
      },
      status(statusCode) {
        assert.equal(statusCode, 200);
        return this;
      }
    },
    (error) => {
      throw error;
    }
  );

  assert.deepEqual(inboxCalls, [
    {
      limit: 10,
      requesterId: 'account-1'
    }
  ]);
  assert.deepEqual(responseBody, {
    items: []
  });
});

test('direct-message repository preserves null inbox rows from storage adapters', () => {
  const directMessageRepository = createDirectMessageRepository({
    db: {
      prepare(sql) {
        if (
          sql.includes('FROM direct_message_messages AS message') &&
          sql.includes('friendUserId')
        ) {
          return createDefaultStatement({
            all() {
              return [null];
            }
          });
        }

        return createDefaultStatement();
      }
    }
  });

  assert.deepEqual(
    directMessageRepository.listIncomingInboxEntries({
      limit: 1,
      recipientId: 'account-1'
    }),
    [null]
  );
});

test('spectate invite router maps received invites and forwards list failures through error middleware', async () => {
  function createRouteApp(spectateInviteService) {
    const app = express();
    app.use(express.json());
    app.use((request, _response, next) => {
      request.authenticatedSession = {
        accountId: 'account-host'
      };
      next();
    });
    app.use('/api', createSpectateInviteRouter({
      requireRole: {
        requireRole() {
          return (_request, _response, next) => next();
        }
      },
      spectateInviteAcceptanceService: {
        acceptInvite() {
          return {};
        }
      },
      spectateInviteService
    }));
    app.use(errorHandler);
    return app;
  }

  const successServer = await startTestServer(createRouteApp({
    createInvites() {
      return {
        invites: [],
        matchId: 'match-1'
      };
    },
    listInviteableFriends() {
      return [];
    },
    listReceivedInvites() {
      return [
        {
          deliveryChannel: SPECTATE_DELIVERY_CHANNEL.MIXED,
          deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
          expiresAt: '2026-03-26T18:00:00.000Z',
          inviteId: 'invite-received-1',
          matchId: 'match-1',
          senderDisplayName: 'Host User',
          senderUserId: 'account-host',
          sentAt: '2026-03-25T18:00:00.000Z',
          status: SPECTATE_INVITE_STATUS.DELIVERED
        }
      ];
    }
  }));

  try {
    const response = await fetch(`${successServer.baseUrl}/api/spectate-invites`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      invites: [
        {
          deliveryChannel: 'mixed',
          deliveryStatus: 'delivered',
          expiresAt: '2026-03-26T18:00:00.000Z',
          inviteId: 'invite-received-1',
          matchId: 'match-1',
          senderDisplayName: 'Host User',
          senderUserId: 'account-host',
          sentAt: '2026-03-25T18:00:00.000Z',
          status: 'delivered'
        }
      ]
    });
  } finally {
    await successServer.close();
  }

  const failureServer = await startTestServer(createRouteApp({
    createInvites() {
      return {
        invites: [],
        matchId: 'match-1'
      };
    },
    listInviteableFriends() {
      return [];
    },
    listReceivedInvites() {
      throw new Error('received invites failed');
    }
  }));

  try {
    const response = await fetch(`${failureServer.baseUrl}/api/spectate-invites`);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.'
    });
  } finally {
    await failureServer.close();
  }
});

test('spectate invite service lists received invites with sender-name resolution, expiry filtering, and fallback labels', () => {
  const clock = createFakeClock('2026-03-26T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const service = createSpectateInviteService({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      getPresence(userId) {
        if (userId === 'sender-presence') {
          return {
            displayName: '  Presence Sender  '
          };
        }

        if (userId === 'sender-blank') {
          return {
            displayName: '   '
          };
        }

        return null;
      },
      listFriends() {
        return [
          {
            displayName: 'Friend Sender',
            userId: 'sender-friend'
          }
        ];
      }
    },
    rbacGuard: {
      assertCanInviteToSpectate() {}
    },
    spectateInviteEventsPublisher: createSpectateInviteEventsPublisher(),
    spectateInviteMetrics: createSpectateInviteMetrics(),
    spectateInviteNotifier: createSpectateInviteNotifier(),
    spectateInviteRepository: repository,
    spectateInviteRetryPolicy: createSpectateInviteRetryPolicy()
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T16:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-friend',
      matchId: 'match-received',
      senderUserId: 'sender-friend',
      status: SPECTATE_INVITE_STATUS.DELIVERED,
      updatedAt: '2026-03-26T16:05:00.000Z'
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T17:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-presence',
      matchId: 'match-received',
      senderUserId: 'sender-presence',
      status: SPECTATE_INVITE_STATUS.QUEUED,
      updatedAt: '2026-03-26T17:10:00.000Z'
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T17:30:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-fallback',
      matchId: 'match-received',
      senderUserId: 'sender-blank',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T15:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-failed',
      matchId: 'match-received',
      senderUserId: 'sender-failed',
      status: SPECTATE_INVITE_STATUS.FAILED
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T14:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      expiresAt: '2026-03-26T15:00:00.000Z',
      friendUserId: 'account-recipient',
      inviteId: 'invite-expired',
      matchId: 'match-received',
      senderUserId: 'sender-expired',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );

  const invites = service.listReceivedInvites({
    sessionAccountId: 'account-recipient'
  });

  assert.deepEqual(
    invites.map((invite) => [invite.inviteId, invite.senderDisplayName]),
    [
      ['invite-fallback', 'Registered player'],
      ['invite-presence', 'Presence Sender'],
      ['invite-friend', 'Friend Sender']
    ]
  );
  assert.equal(repository.getInvite('invite-expired').status, SPECTATE_INVITE_STATUS.EXPIRED);
});

test('spectate invite service sorts received invites by updatedAt and falls back to createdAt when updatedAt is missing', () => {
  const clock = createFakeClock('2026-03-26T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const service = createSpectateInviteService({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      getPresence(userId) {
        return {
          displayName: userId === 'sender-created-fallback' ? 'Created Fallback' : 'Updated Sender'
        };
      },
      listFriends() {
        return [];
      }
    },
    rbacGuard: {
      assertCanInviteToSpectate() {}
    },
    spectateInviteEventsPublisher: createSpectateInviteEventsPublisher(),
    spectateInviteMetrics: createSpectateInviteMetrics(),
    spectateInviteNotifier: createSpectateInviteNotifier(),
    spectateInviteRepository: repository,
    spectateInviteRetryPolicy: createSpectateInviteRetryPolicy()
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T19:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-created-fallback',
      matchId: 'match-sorted',
      senderUserId: 'sender-created-fallback',
      status: SPECTATE_INVITE_STATUS.DELIVERED,
      updatedAt: null
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T15:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-updated',
      matchId: 'match-sorted',
      senderUserId: 'sender-updated',
      status: SPECTATE_INVITE_STATUS.DELIVERED,
      updatedAt: '2026-03-26T18:30:00.000Z'
    })
  );

  const invites = service.listReceivedInvites({
    sessionAccountId: 'account-recipient'
  });

  assert.deepEqual(
    invites.map((invite) => invite.inviteId),
    ['invite-created-fallback', 'invite-updated']
  );
});

test('spectate invite service sorts received invites by createdAt when compared invites both omit updatedAt', () => {
  const clock = createFakeClock('2026-03-26T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const service = createSpectateInviteService({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      getPresence(userId) {
        return {
          displayName: userId
        };
      },
      listFriends() {
        return [];
      }
    },
    rbacGuard: {
      assertCanInviteToSpectate() {}
    },
    spectateInviteEventsPublisher: createSpectateInviteEventsPublisher(),
    spectateInviteMetrics: createSpectateInviteMetrics(),
    spectateInviteNotifier: createSpectateInviteNotifier(),
    spectateInviteRepository: repository,
    spectateInviteRetryPolicy: createSpectateInviteRetryPolicy()
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T17:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-created-earlier',
      matchId: 'match-created-sort',
      senderUserId: 'sender-earlier',
      status: SPECTATE_INVITE_STATUS.DELIVERED,
      updatedAt: null
    })
  );
  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T17:30:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.QUEUED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-created-later',
      matchId: 'match-created-sort',
      senderUserId: 'sender-later',
      status: SPECTATE_INVITE_STATUS.QUEUED,
      updatedAt: null
    })
  );

  const invites = service.listReceivedInvites({
    sessionAccountId: 'account-recipient'
  });

  assert.deepEqual(
    invites.map((invite) => invite.inviteId),
    ['invite-created-later', 'invite-created-earlier']
  );
});

test('spectate invite service falls back to the registered-player label when received-invite sender lookups throw', () => {
  const clock = createFakeClock('2026-03-26T18:00:00.000Z');
  const repository = createSpectateInviteRepository();
  const service = createSpectateInviteService({
    clock: {
      now: () => clock.now()
    },
    friendsPresenceService: {
      getPresence() {
        throw new Error('presence unavailable');
      },
      listFriends() {
        throw new Error('friends unavailable');
      }
    },
    rbacGuard: {
      assertCanInviteToSpectate() {}
    },
    spectateInviteEventsPublisher: createSpectateInviteEventsPublisher(),
    spectateInviteMetrics: createSpectateInviteMetrics(),
    spectateInviteNotifier: createSpectateInviteNotifier(),
    spectateInviteRepository: repository,
    spectateInviteRetryPolicy: createSpectateInviteRetryPolicy()
  });

  repository.createInvite(
    createSpectateInviteRecord({
      createdAt: '2026-03-26T17:00:00.000Z',
      deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
      friendUserId: 'account-recipient',
      inviteId: 'invite-throwing-fallback',
      matchId: 'match-throwing',
      senderUserId: 'sender-throwing',
      status: SPECTATE_INVITE_STATUS.DELIVERED
    })
  );

  const invites = service.listReceivedInvites({
    sessionAccountId: 'account-recipient'
  });
  assert.equal(invites[0].senderDisplayName, 'Registered player');
});

test('match-powerup models and services omit empty initiating display names from review and reconnect payloads', () => {
  const reviewRecord = createOpponentUsageReviewRecord({
    authoritativeStateVersion: 1,
    initiatingParticipantDisplayName: '   ',
    initiatingParticipantId: 'participant-1',
    matchId: 'match-1',
    powerupId: 'block',
    recordedAt: '2026-03-26T18:00:00.000Z',
    reviewRecordId: 'review-1',
    reviewSummary: 'Participant used Block.',
    sequenceNumber: 1,
    usageOutcomeId: 'usage-1'
  });
  assert.equal('initiatingParticipantDisplayName' in reviewRecord, false);

  const reconnectSummary = createReconnectOpponentUsageSummary({
    authoritativeStateVersion: 1,
    initiatingParticipantDisplayName: '',
    initiatingParticipantId: 'participant-1',
    participantId: 'participant-2',
    powerupId: 'block',
    publishedAt: '2026-03-26T18:01:00.000Z',
    reconnectSummaryId: 'summary-1',
    sequenceNumber: 1,
    summaryMessage: 'Participant used block.',
    usageOutcomeId: 'usage-1'
  });
  assert.equal('initiatingParticipantDisplayName' in reconnectSummary, false);

  const reviewService = createOpponentUsageReviewService();
  const reviewFromService = reviewService.createRecord({
    authoritativeStateVersion: 2,
    initiatingParticipantDisplayName: '   ',
    initiatingParticipantId: '',
    matchId: 'match-1',
    powerupDisplayName: 'Block',
    powerupId: 'block',
    recordedAt: '2026-03-26T18:02:00.000Z',
    sequenceNumber: 2,
    usageOutcomeId: 'usage-2',
    usageSummary: 'Stopped the next guess.'
  });
  assert.equal('initiatingParticipantDisplayName' in reviewFromService, false);

  const reconnectService = createOpponentUsageReconnectService();
  const deliveryRecord = {
    deliveredAt: null,
    deliveryMode: 'live_notice',
    deliveryStatus: 'missed_due_to_disconnect',
    recipientParticipantId: 'participant-2',
    recipientRole: 'opponent',
    usageOutcomeId: 'usage-3'
  };
  const [summaryFromService] = reconnectService.createSummaries({
    deliveryRecords: [deliveryRecord],
    outcomesById: new Map([
      [
        'usage-3',
        {
          authoritativeStateVersion: 3,
          effectSummary: 'Stopped the timer.',
          initiatingParticipantId: '',
          powerupId: 'freeze',
          sequenceNumber: 3,
          usageOutcomeId: 'usage-3'
        }
      ]
    ]),
    participantId: 'participant-2',
    publishedAt: '2026-03-26T18:03:00.000Z'
  });
  assert.equal('initiatingParticipantDisplayName' in summaryFromService, false);
});

test('registration validator reports MFA-specific missing and format errors', () => {
  const missingCode = validateRegistrationInput({
    email: 'player@example.com',
    mfaEnabled: true,
    password: 'StrongPass1',
    username: 'player'
  });
  assert.equal(missingCode.isValid, false);
  assert.deepEqual(missingCode.fieldErrors, [
    {
      field: 'mfaSetupId',
      message: 'Scan or provision your authenticator app before enabling MFA.',
      reason: 'missing_required_field'
    },
    {
      field: 'mfaCode',
      message: 'Enter the current authenticator code to confirm MFA setup.',
      reason: 'missing_required_field'
    }
  ]);

  const invalidCode = validateRegistrationInput({
    email: 'player@example.com',
    mfaCode: '12ab',
    mfaSetupId: 'setup-1',
    mfaEnabled: true,
    password: 'StrongPass1',
    username: 'player'
  });
  assert.equal(invalidCode.isValid, false);
  assert.deepEqual(invalidCode.fieldErrors, [
    {
      field: 'mfaCode',
      message: 'Authenticator codes must be exactly 6 digits.',
      reason: 'invalid_format'
    }
  ]);
});

test('registration transaction service stores sealed TOTP secrets only for verified MFA setups', () => {
  const totpConfig = getAuthTotpConfig();
  const totpSecretSealer = createTotpSecretSealer({
    encryptionKey: totpConfig.encryptionKey
  });
  const secret = generateBase32Secret(totpConfig.secretLengthBytes);
  const now = new Date('2026-03-26T18:00:00.000Z');
  const code = generateTotpCode({
    date: now,
    digits: totpConfig.digits,
    periodSeconds: totpConfig.periodSeconds,
    secret
  });
  const setupRecord = {
    ...totpSecretSealer.sealSecret(secret),
    expiresAt: '2026-03-26T18:10:00.000Z',
    setupId: 'setup-enabled',
    status: 'pending'
  };
  const securityWrites = [];
  const setupStatusWrites = [];
  const registrationTransactionService = createRegistrationTransactionService({
    authTotpConfig: totpConfig,
    clock: {
      now() {
        return now;
      }
    },
    db: {
      prepare() {
        return {
          run(parameters) {
            securityWrites.push(parameters);
          }
        };
      },
      transaction(callback) {
        return (registration) => callback(registration);
      }
    },
    mfaTotpSetupModel: {
      findById(setupId) {
        return setupId === setupRecord.setupId ? setupRecord : null;
      },
      updateStatus(update) {
        setupStatusWrites.push(update);
        return update;
      }
    },
    playerAccountModel: {
      create(account) {
        return account;
      },
      findById() {
        return null;
      },
      findByIdentity() {
        return {
          byEmail: null,
          byUsername: null
        };
      }
    },
    playerCompetitiveProfileModel: {
      create(profile) {
        return profile;
      },
      findByAccountId() {
        return null;
      }
    },
    registrationIdempotencyModel: {
      create() {},
      findRecentByFingerprint() {
        return null;
      }
    },
    totpSecretSealer
  });

  registrationTransactionService.create({
    currentRole: ROLES.REGISTERED_USER,
    fingerprint: 'fingerprint-mfa-enabled',
    input: {
      emailCanonical: 'enabled@example.com',
      mfaCode: code,
      mfaEnabled: true,
      mfaSetupId: 'setup-enabled',
      username: 'enabled-user'
    },
    passwordHash: 'password-hash'
  });
  registrationTransactionService.create({
    currentRole: ROLES.REGISTERED_USER,
    fingerprint: 'fingerprint-mfa-disabled',
    input: {
      emailCanonical: 'disabled@example.com',
      mfaCode: '',
      mfaEnabled: false,
      mfaSetupId: '',
      username: 'disabled-user'
    },
    passwordHash: 'password-hash'
  });

  assert.equal(securityWrites[0].mfaEnabled, 1);
  assert.equal(securityWrites[0].mfaCodeHash, null);
  assert.equal(
    securityWrites[0].mfaTotpSecretCiphertext,
    setupRecord.secretCiphertext
  );
  assert.equal(securityWrites[1].mfaEnabled, 0);
  assert.equal(securityWrites[1].mfaCodeHash, null);
  assert.deepEqual(setupStatusWrites, [
    {
      setupId: 'setup-enabled',
      status: 'consumed'
    }
  ]);
});

test('registration transaction service rejects expired MFA setup records and invalid authenticator codes', () => {
  const totpConfig = getAuthTotpConfig();
  const totpSecretSealer = createTotpSecretSealer({
    encryptionKey: totpConfig.encryptionKey
  });
  const secret = generateBase32Secret(totpConfig.secretLengthBytes);
  const now = new Date('2026-03-26T18:00:00.000Z');
  const sealedSecret = totpSecretSealer.sealSecret(secret);
  const baseDependencies = {
    authTotpConfig: totpConfig,
    clock: {
      now() {
        return now;
      }
    },
    db: {
      prepare() {
        return {
          run() {}
        };
      },
      transaction(callback) {
        return (registration) => callback(registration);
      }
    },
    playerAccountModel: {
      create(account) {
        return account;
      },
      findById() {
        return null;
      },
      findByIdentity() {
        return {
          byEmail: null,
          byUsername: null
        };
      }
    },
    playerCompetitiveProfileModel: {
      create(profile) {
        return profile;
      },
      findByAccountId() {
        return null;
      }
    },
    registrationIdempotencyModel: {
      create() {},
      findRecentByFingerprint() {
        return null;
      }
    },
    totpSecretSealer
  };

  const expiredSetupService = createRegistrationTransactionService({
    ...baseDependencies,
    mfaTotpSetupModel: {
      findById() {
        return {
          ...sealedSecret,
          expiresAt: '2026-03-26T17:59:59.000Z',
          setupId: 'setup-expired',
          status: 'pending'
        };
      },
      updateStatus() {
        throw new Error('updateStatus should not run for invalid setup');
      }
    }
  });

  assert.throws(
    () => expiredSetupService.create({
      currentRole: ROLES.REGISTERED_USER,
      fingerprint: 'expired-setup',
      input: {
        emailCanonical: 'expired@example.com',
        mfaCode: '123456',
        mfaEnabled: true,
        mfaSetupId: 'setup-expired',
        username: 'expired-user'
      },
      passwordHash: 'password-hash'
    }),
    (error) => {
      assert.equal(error.errorCode, 'invalid_mfa_setup');
      assert.equal(error.fieldErrors[0].field, 'mfaSetupId');
      return true;
    }
  );

  const invalidCodeService = createRegistrationTransactionService({
    ...baseDependencies,
    mfaTotpSetupModel: {
      findById() {
        return {
          ...sealedSecret,
          expiresAt: '2026-03-26T18:10:00.000Z',
          setupId: 'setup-pending',
          status: 'pending'
        };
      },
      updateStatus() {
        throw new Error('updateStatus should not run for invalid code');
      }
    }
  });

  assert.throws(
    () => invalidCodeService.create({
      currentRole: ROLES.REGISTERED_USER,
      fingerprint: 'invalid-code',
      input: {
        emailCanonical: 'invalid@example.com',
        mfaCode: '000000',
        mfaEnabled: true,
        mfaSetupId: 'setup-pending',
        username: 'invalid-user'
      },
      passwordHash: 'password-hash'
    }),
    (error) => {
      assert.equal(error.errorCode, 'invalid_mfa_code');
      assert.equal(error.fieldErrors[0].field, 'mfaCode');
      return true;
    }
  );
});

test('join attempt service omits blank participant display names when projecting lobby participants into a started match', () => {
  const clock = createFakeClock('2026-03-26T18:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-BLANK-DISPLAY',
      participants: [
        createPublicLobbyParticipant({
          displayName: '   ',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-existing',
          playerId: 'account:existing-account',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService: createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository
    }),
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
  });

  const result = joinAttemptService.joinPublicLobby({
    player: {
      accountId: 'joiner-account',
      displayName: 'Joiner',
      role: ROLES.REGISTERED_USER
    },
    preferences: {
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    }
  });

  assert.equal(result.result, 'assigned');
  const existingParticipant = createdMatchPayload.participants.find(
    (participant) => participant.participantId === 'participant-existing'
  );
  assert.equal('displayName' in existingParticipant, false);
});

test('private lobby start service preserves trimmed display names when projecting participants into a started match', () => {
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby({
    connectedAt: '2026-03-26T18:05:00.000Z',
    createdAt: '2026-03-26T17:00:00.000Z',
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId: 'account-host',
    hostParticipantId: 'participant-host',
    inviteCode: 'PRIVATE-DISPLAY',
    inviteCredentials: [],
    inviteExpiresAt: '2026-03-27T17:00:00.000Z',
    inviteLink: '/lobbies/join/PRIVATE-DISPLAY',
    lobbyId: 'PRIVATE-DISPLAY',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'account-host',
        canInvite: true,
        displayName: '  Host Display  ',
        joinedAt: '2026-03-26T17:00:00.000Z',
        participantId: 'participant-host',
        playerId: null,
        playerLabel: '',
        removedAt: null,
        role: 'host'
      },
      {
        accountId: null,
        canInvite: false,
        displayName: '',
        joinedAt: '2026-03-26T17:05:00.000Z',
        participantId: 'participant-guest',
        playerId: 'guest:guest-1',
        playerLabel: 'Guest Label',
        removedAt: null,
        role: 'invited'
      }
    ],
    settings: {
      maxPlayers: 2,
      powerupSlotsPerPlayer: 0,
      turnTimerSeconds: 45
    },
    status: 'active',
    visibility: 'private'
  });

  let createdMatchPayload = null;
  const startService = createPrivateLobbyStartService({
    clock: {
      now() {
        return new Date('2026-03-26T18:10:00.000Z');
      }
    },
    errorCatalog: createLobbyErrorCatalog(),
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(payload) {
        createdMatchPayload = payload;
        return {
          ...payload,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    }
  });

  startService.startMatch({
    lobbyId: 'PRIVATE-DISPLAY',
    sessionAccountId: 'account-host'
  });

  const hostParticipant = createdMatchPayload.participants.find(
    (participant) => participant.participantId === 'participant-host'
  );
  assert.equal(hostParticipant.displayName, 'Host Display');
});
