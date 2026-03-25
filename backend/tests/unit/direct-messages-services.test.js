/* Purpose: Cover UC-24 direct-message helpers, guards, services, and realtime utilities at branch level. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createDirectMessageError } from '../../src/api/directMessages/directMessageErrorPresenter.js';
import { createDirectMessageController } from '../../src/api/directMessages/directMessageController.js';
import { createDirectMessageAccessGuard } from '../../src/auth/directMessageAccessGuard.js';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createDirectMessageRetentionPolicy } from '../../src/models/directMessages/DirectMessageRetentionPolicy.js';
import { createModerationReviewEvent } from '../../src/models/directMessages/ModerationReviewEvent.js';
import { createPlayerAccountModel } from '../../src/models/player-account.js';
import { createDirectMessagePermissionService } from '../../src/services/directMessages/directMessagePermissionService.js';
import { createDirectMessageModerationRepository } from '../../src/services/directMessages/directMessageModerationRepository.js';
import { createDirectMessageModerationService } from '../../src/services/directMessages/directMessageModerationService.js';
import { createDirectMessageRateLimitService } from '../../src/services/directMessages/directMessageRateLimitService.js';
import { createDirectMessageRepository } from '../../src/services/directMessages/directMessageRepository.js';
import { createDirectMessageRetentionService } from '../../src/services/directMessages/directMessageRetentionService.js';
import { createDirectMessageService } from '../../src/services/directMessages/directMessageService.js';
import {
  createDirectMessageBroadcaster,
  createDirectMessageStreamId
} from '../../src/realtime/directMessages/directMessageBroadcaster.js';
import { createDirectMessageChannel } from '../../src/realtime/directMessages/directMessageChannel.js';

test('direct-message error presenter, access guard, and permission service cover forbidden and not-found branches', async () => {
  assert.throws(
    () => createDirectMessageError('UNKNOWN_DIRECT_MESSAGE_CODE'),
    /Unknown direct-message error code/u
  );

  const guard = createDirectMessageAccessGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'session-user') {
          return {
            accountId: 'account-user',
            role: 'registered_user',
            sessionId,
            status: 'active'
          };
        }

        if (sessionId === 'session-admin') {
          return {
            accountId: 'account-admin',
            role: 'admin',
            sessionId,
            status: 'active'
          };
        }

        if (sessionId === 'session-guest') {
          return {
            accountId: 'account-guest',
            role: 'guest_user',
            sessionId,
            status: 'active'
          };
        }

        if (sessionId === 'session-inactive') {
          return {
            accountId: 'account-inactive',
            role: 'registered_user',
            sessionId,
            status: 'ended'
          };
        }

        return null;
      }
    }
  });

  await new Promise((resolve) => {
    guard.requireRegisteredUser()(
      createMockRequest({
        headers: {
          'x-session-id': 'session-user'
        }
      }),
      {},
      (error) => {
        assert.equal(error, undefined);
        resolve();
      }
    );
  });

  await new Promise((resolve) => {
    guard.requireAdminUser()(
      createMockRequest({
        headers: {
          'x-session-id': 'session-user'
        }
      }),
      {},
      (error) => {
        assert.equal(error.errorCode, 'DIRECT_MESSAGE_MODERATION_FORBIDDEN');
        resolve();
      }
    );
  });

  await new Promise((resolve) => {
    guard.requireRegisteredUser()(
      createMockRequest({
        headers: {
          'x-session-id': 'session-guest'
        }
      }),
      {},
      (error) => {
        assert.equal(error.errorCode, 'DIRECT_MESSAGE_FORBIDDEN');
        resolve();
      }
    );
  });

  await new Promise((resolve) => {
    guard.requireRegisteredUser()(
      createMockRequest({
        headers: {
          'x-session-id': 'session-inactive'
        }
      }),
      {},
      (error) => {
        assert.equal(error.errorCode, 'DIRECT_MESSAGE_UNAUTHENTICATED');
        resolve();
      }
    );
  });

  const permissionService = createDirectMessagePermissionService({
    friendshipRepository: {
      findByUsers() {
        return null;
      }
    },
    playerAccountModel: {
      findById(accountId) {
        return {
          accountId,
          role: 'registered_user',
          status: accountId === 'inactive' ? 'disabled' : 'active'
        };
      }
    }
  });

  assert.throws(
    () =>
      permissionService.ensureConfirmedFriendAccess({
        friendId: 'friend-1',
        requesterId: 'inactive'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_FORBIDDEN'
  );
});

test('direct-message moderation, rate-limit, and retention services cover validation, blocking, and expiry branches', async () => {
  const policy = createDirectMessageRetentionPolicy({
    retentionDays: 1
  });
  const moderationRepository = {
    events: [],
    create(event) {
      this.events.push(event);
      return event;
    },
    findById(eventId) {
      return this.events.find((event) => event.eventId === eventId) ?? null;
    }
  };
  const moderationService = createDirectMessageModerationService({
    directMessageModerationRepository: moderationRepository,
    policy,
    testControls: {
      directMessageModerationUnavailableRemaining: 1
    }
  });

  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: '',
        content: 'hello'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_CLIENT_MESSAGE_ID_INVALID'
  );
  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 123,
        content: 'hello'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_CLIENT_MESSAGE_ID_INVALID'
  );
  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 'valid',
        content: 123
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MESSAGE_EMPTY'
  );
  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 'valid',
        content: 'x'.repeat(501)
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MESSAGE_TOO_LONG'
  );
  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 'valid',
        content: 'bad\u0007value'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MESSAGE_UNSUPPORTED_CHARACTERS'
  );
  assert.throws(
    () =>
      moderationService.evaluateMessage({
        content: 'temporarily unavailable'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MODERATION_UNAVAILABLE'
  );
  assert.deepEqual(
    moderationService.evaluateMessage({
      content: 'contains blocked term'
    }),
    {
      allowed: false,
      matchedTerm: 'blocked',
      reasonCode: 'blocked_term'
    }
  );

  const moderationDisabledService = createDirectMessageModerationService({
    directMessageModerationRepository: moderationRepository,
    moderationEnabled: false,
    policy
  });
  assert.deepEqual(
    moderationDisabledService.evaluateMessage({
      content: 'contains blocked term'
    }),
    {
      allowed: true,
      reasonCode: null
    }
  );

  const blockedEvent = moderationService.recordBlockedMessage({
    content: 'contains blocked term',
    occurredAt: '2026-03-16T20:00:00.000Z',
    reasonCode: 'blocked_term',
    recipientId: 'friend-1',
    senderId: 'sender-1',
    threadId: 'thread-1'
  });
  assert.equal(moderationService.getModerationEvent(blockedEvent.eventId).eventId, blockedEvent.eventId);
  assert.throws(
    () => moderationService.getModerationEvent('missing-event'),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MODERATION_EVENT_NOT_FOUND'
  );

  const rateLimitStates = new Map();
  const rateLimitService = createDirectMessageRateLimitService({
    clock: {
      now: () => new Date('2026-03-16T20:00:00.000Z')
    },
    directMessageRepository: {
      getRateLimitState(senderId) {
        return rateLimitStates.get(senderId) ?? null;
      },
      saveRateLimitState(state) {
        rateLimitStates.set(state.senderId, state);
        return state;
      }
    },
    policy: createDirectMessageRetentionPolicy({
      rateLimitMaxAccepted: 1,
      rateLimitWindowSeconds: 60
    })
  });
  assert.equal(rateLimitService.consume({ senderId: 'sender-1' }).allowed, true);
  assert.equal(rateLimitService.consume({ senderId: 'sender-1' }).allowed, false);
  rateLimitStates.set('sender-2', {
    acceptedMessageCount: 99,
    blockedUntil: '2026-03-16T20:00:30.000Z',
    senderId: 'sender-2',
    windowEndsAt: '2026-03-16T20:01:00.000Z',
    windowStartedAt: '2026-03-16T20:00:00.000Z'
  });
  const blockedRateLimit = rateLimitService.consume({
    senderId: 'sender-2'
  });
  assert.equal(blockedRateLimit.allowed, false);
  assert.equal(blockedRateLimit.retryAfterSeconds, 30);

  const defaultClockRateLimitStates = new Map();
  const defaultClockRateLimitService = createDirectMessageRateLimitService({
    directMessageRepository: {
      getRateLimitState(senderId) {
        return defaultClockRateLimitStates.get(senderId) ?? null;
      },
      saveRateLimitState(state) {
        defaultClockRateLimitStates.set(state.senderId, state);
        return state;
      }
    },
    policy: createDirectMessageRetentionPolicy({
      rateLimitMaxAccepted: 2,
      rateLimitWindowSeconds: 60
    })
  });
  const defaultClockRateLimit = defaultClockRateLimitService.consume({
    senderId: 'sender-default'
  });
  assert.equal(defaultClockRateLimit.allowed, true);
  assert.equal(Number.isNaN(Date.parse(defaultClockRateLimit.state.windowStartedAt)), false);

  const retentionService = createDirectMessageRetentionService({
    clock: {
      now: () => new Date('2026-03-16T20:00:00.000Z')
    },
    directMessageRepository: {
      purgeExpiredThreads({ cutoffIso }) {
        return [cutoffIso];
      },
      removeThreadHistory({ threadId }) {
        return threadId === 'thread-1';
      }
    },
    policy
  });
  assert.equal(
    retentionService.calculateExpiresAt({
      acceptedAt: '2026-03-16T20:00:00.000Z'
    }),
    '2026-03-17T20:00:00.000Z'
  );
  assert.deepEqual(retentionService.purgeExpiredHistory(), ['2026-03-16T20:00:00.000Z']);
  assert.equal(retentionService.applyEarlierRemoval({ threadId: 'thread-1' }), true);

  const defaultClockRetentionService = createDirectMessageRetentionService({
    directMessageRepository: {
      purgeExpiredThreads({ cutoffIso }) {
        return cutoffIso;
      },
      removeThreadHistory() {
        return false;
      }
    },
    policy
  });
  const defaultRetentionCutoff = defaultClockRetentionService.purgeExpiredHistory();
  assert.equal(Number.isNaN(Date.parse(defaultRetentionCutoff)), false);
});

test('direct-message realtime helpers clone events and publish pending reconnect deliveries on subscribe', async () => {
  const broadcaster = createDirectMessageBroadcaster();
  const publishedEvents = [];
  const channel = createDirectMessageChannel({
    directMessageBroadcaster: broadcaster,
    directMessageService: {
      presentPendingMessages() {
        return [
          {
            clientMessageId: 'pending-1',
            content: 'pending body',
            createdAt: '2026-03-16T20:00:00.000Z',
            deliveryState: 'presented_after_reconnect',
            messageId: 'message-1',
            recipientId: 'friend-1',
            senderId: 'sender-1',
            threadId: 'thread-1'
          }
        ];
      }
    }
  });

  const unsubscribe = channel.subscribe({
    threadId: 'thread-1',
    userId: 'friend-1'
  }, (event) => {
    publishedEvents.push(event);
  });
  unsubscribe();

  assert.deepEqual(
    broadcaster.listPublishedEvents({
      threadId: 'missing-thread',
      userId: 'missing-user'
    }),
    []
  );

  assert.equal(
    createDirectMessageStreamId({
      threadId: 'thread-1',
      userId: 'friend-1'
    }),
    'thread-1::friend-1'
  );
  assert.deepEqual(
    publishedEvents.map((event) => event.eventType),
    ['dm.message.received']
  );
  assert.equal(
    broadcaster.listPublishedEvents({
      threadId: 'thread-1',
      userId: 'friend-1'
    }).length,
    1
  );
  assert.equal(
    createModerationReviewEvent({
      content: '   ',
      reasonCode: 'blocked_term',
      recipientId: 'friend-1',
      senderId: 'sender-1'
    }).redactedPreview,
    null
  );
  assert.equal(
    createModerationReviewEvent({
      content: 'short preview',
      reasonCode: 'blocked_term',
      recipientId: 'friend-1',
      senderId: 'sender-1'
    }).redactedPreview,
    'short preview'
  );
  assert.equal(
    createModerationReviewEvent({
      content: 'x'.repeat(40),
      reasonCode: 'blocked_term',
      recipientId: 'friend-1',
      senderId: 'sender-1'
    }).redactedPreview,
    `${'x'.repeat(32)}...`
  );
});

test('direct-message controller, repositories, and service edge branches stay stable', async () => {
  const controller = createDirectMessageController({
    directMessageModerationService: {
      getModerationEvent() {
        throw new Error('moderation controller failure');
      }
    },
    directMessageService: {
      getThread() {
        return {
          friendId: 'friend-1',
          messages: [],
          threadId: 'thread-1'
        };
      },
      hideThread() {
        throw new Error('hide controller failure');
      },
      sendMessage() {
        return {
          clientMessageId: 'dm-1',
          content: 'hello',
          createdAt: '2026-03-16T20:00:00.000Z',
          deliveryState: 'delivered_online',
          messageId: 'message-1',
          recipientId: 'friend-1',
          senderId: 'account-1',
          threadId: 'thread-1'
        };
      }
    }
  });

  let forwardedError = null;
  controller.getModerationEvent(
    {
      params: {
        eventId: 'event-1'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );
  assert.equal(forwardedError?.message, 'moderation controller failure');

  forwardedError = null;
  controller.hideThread(
    {
      directMessageAccess: {
        session: {
          accountId: 'account-1'
        }
      },
      params: {
        friendId: 'friend-1'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );
  assert.equal(forwardedError?.message, 'hide controller failure');

  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const playerAccountModel = createPlayerAccountModel({
      db
    });
    playerAccountModel.create({
      accountId: 'sender-1',
      createdAt: '2026-03-16T19:59:00.000Z',
      creationSource: 'self_registration',
      emailCanonical: 'sender@example.com',
      passwordHash: 'hash',
      role: 'registered_user',
      status: 'active',
      username: 'sender'
    });
    playerAccountModel.create({
      accountId: 'friend-1',
      createdAt: '2026-03-16T19:59:00.000Z',
      creationSource: 'self_registration',
      emailCanonical: 'friend@example.com',
      passwordHash: 'hash',
      role: 'registered_user',
      status: 'active',
      username: 'friend'
    });

    const moderationRepository = createDirectMessageModerationRepository({
      db
    });
    const moderationEvent = createModerationReviewEvent({
      content: 'blocked phrase',
      eventId: 'event-1',
      occurredAt: '2026-03-16T20:00:00.000Z',
      reasonCode: 'blocked_term',
      recipientId: 'friend-1',
      senderId: 'sender-1',
      threadId: null
    });
    moderationRepository.create(moderationEvent);
    assert.equal(moderationRepository.listEvents().length, 1);
    assert.equal(moderationRepository.findById('event-1')?.eventId, 'event-1');
    assert.equal(moderationRepository.findById('missing-event'), null);

    const directMessageRepository = createDirectMessageRepository({
      db
    });
    const thread = directMessageRepository.getOrCreateThread({
      createdAt: '2026-03-16T20:00:00.000Z',
      participantAId: 'sender-1',
      participantBId: 'friend-1'
    });
    const storedMessage = directMessageRepository.storeAcceptedMessage({
      message: {
        clientMessageId: 'client-1',
        content: 'hello there',
        createdAt: '2026-03-16T20:00:00.000Z',
        deliveryState: 'delivered_online',
        messageId: 'message-1',
        moderationState: 'accepted',
        recipientId: 'friend-1',
        senderId: 'sender-1',
        threadId: thread.threadId
      },
      retentionExpiresAt: '2026-03-17T20:00:00.000Z'
    });
    assert.equal(storedMessage?.messageId, 'message-1');
    assert.equal(directMessageRepository.findMessageById('message-1')?.content, 'hello there');
    assert.equal(directMessageRepository.listMessages({ threadId: thread.threadId }).length, 1);
    assert.equal(
      directMessageRepository.getThreadVisibility({
        playerId: 'missing-player',
        threadId: 'missing-thread'
      }),
      null
    );
    assert.equal(directMessageRepository.findMessageById('missing-message'), null);
  } finally {
    db.close();
  }

  const policy = createDirectMessageRetentionPolicy();
  const blockedModerationEvents = [];
  const blockedService = createDirectMessageService({
    authenticatedSessionModel: {
      findActiveByAccountId() {
        return null;
      }
    },
    db: {
      transaction(callback) {
        return (input) => callback(input);
      }
    },
    directMessageModerationService: {
      evaluateMessage() {
        return {
          allowed: false,
          reasonCode: 'blocked_term'
        };
      },
      normalizeSubmission({ clientMessageId, content }) {
        return {
          clientMessageId,
          content
        };
      },
      recordBlockedMessage(event) {
        blockedModerationEvents.push(event);
        return {
          eventId: 'event-blocked'
        };
      }
    },
    directMessagePermissionService: {
      ensureConfirmedFriendAccess() {}
    },
    directMessageRateLimitService: {
      consume() {
        return {
          allowed: true
        };
      }
    },
    directMessageRepository: {
      findThreadByParticipants() {
        return {
          threadId: 'thread-existing'
        };
      },
      getOrCreateThread() {
        return {
          threadId: 'thread-existing'
        };
      },
      listMessages() {
        return [];
      },
      markMessagesPresentedAfterReconnect() {
        return [];
      },
      setThreadVisibility() {
        return null;
      },
      storeAcceptedMessage() {
        throw new Error('blocked messages must not be stored');
      }
    },
    directMessageRetentionService: {
      calculateExpiresAt() {
        return '2026-03-17T20:00:00.000Z';
      }
    },
    policy,
    sendIdempotencyRepository: {
      deleteExpired() {},
      findActiveRecord() {
        return null;
      },
      saveAcceptedRecord() {}
    }
  });
  assert.throws(
    () =>
      blockedService.sendMessage({
        clientMessageId: 'dm-blocked',
        content: 'forbidden text',
        friendId: 'friend-1',
        requesterId: 'sender-1'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MODERATION_BLOCKED'
  );
  assert.equal(blockedModerationEvents[0]?.threadId, 'thread-existing');

  const blockedServiceWithoutThread = createDirectMessageService({
    authenticatedSessionModel: {
      findActiveByAccountId() {
        return null;
      }
    },
    db: {
      transaction(callback) {
        return (input) => callback(input);
      }
    },
    directMessageModerationService: {
      evaluateMessage() {
        return {
          allowed: false,
          reasonCode: 'blocked_term'
        };
      },
      normalizeSubmission({ clientMessageId, content }) {
        return {
          clientMessageId,
          content
        };
      },
      recordBlockedMessage(event) {
        blockedModerationEvents.push(event);
        return {
          eventId: 'event-blocked-no-thread'
        };
      }
    },
    directMessagePermissionService: {
      ensureConfirmedFriendAccess() {}
    },
    directMessageRateLimitService: {
      consume() {
        return {
          allowed: true
        };
      }
    },
    directMessageRepository: {
      findThreadByParticipants() {
        return null;
      },
      getOrCreateThread() {
        return {
          threadId: 'thread-created'
        };
      },
      listMessages() {
        return [];
      },
      markMessagesPresentedAfterReconnect() {
        return [];
      },
      setThreadVisibility() {
        return null;
      },
      storeAcceptedMessage() {
        throw new Error('blocked messages must not be stored');
      }
    },
    directMessageRetentionService: {
      calculateExpiresAt() {
        return '2026-03-17T20:00:00.000Z';
      }
    },
    policy,
    sendIdempotencyRepository: {
      deleteExpired() {},
      findActiveRecord() {
        return null;
      },
      saveAcceptedRecord() {}
    }
  });
  assert.throws(
    () =>
      blockedServiceWithoutThread.sendMessage({
        clientMessageId: 'dm-blocked-no-thread',
        content: 'forbidden text',
        friendId: 'friend-1',
        requesterId: 'sender-1'
      }),
    (error) => error.errorCode === 'DIRECT_MESSAGE_MODERATION_BLOCKED'
  );
  assert.equal(blockedModerationEvents.at(-1)?.threadId, null);

  const service = createDirectMessageService({
    authenticatedSessionModel: {
      findActiveByAccountId() {
        return {
          sessionId: 'session-1'
        };
      }
    },
    db: {
      transaction(callback) {
        return (input) => callback(input);
      }
    },
    directMessageModerationService: {
      evaluateMessage() {
        return {
          allowed: true,
          reasonCode: null
        };
      },
      normalizeSubmission({ clientMessageId, content }) {
        return {
          clientMessageId,
          content
        };
      }
    },
    directMessagePermissionService: {
      ensureConfirmedFriendAccess() {}
    },
    directMessageRateLimitService: {
      consume() {
        return {
          allowed: true
        };
      }
    },
    directMessageRepository: {
      findThreadByParticipants() {
        return null;
      },
      getOrCreateThread() {
        return {
          threadId: 'thread-1'
        };
      },
      listMessages() {
        throw new Error('unexpected history failure');
      },
      markMessagesPresentedAfterReconnect() {
        return [];
      },
      setThreadVisibility() {
        return null;
      },
      storeAcceptedMessage() {
        throw new Error('unexpected storage failure');
      }
    },
    directMessageRetentionService: {
      calculateExpiresAt() {
        return '2026-03-17T20:00:00.000Z';
      }
    },
    policy,
    sendIdempotencyRepository: {
      deleteExpired() {},
      findActiveRecord() {
        return null;
      },
      saveAcceptedRecord() {}
    }
  });

  assert.throws(
    () =>
      service.getThread({
        friendId: 'friend-1',
        requesterId: 'sender-1'
      }),
    /unexpected history failure/u
  );
  assert.throws(
    () =>
      service.sendMessage({
        clientMessageId: 'dm-1',
        content: 'hello',
        friendId: 'friend-1',
        requesterId: 'sender-1'
      }),
    /unexpected storage failure/u
  );
});
