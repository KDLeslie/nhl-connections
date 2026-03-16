/* Purpose: Cover UC-23 lobby-chat runtime services, publishers, and error helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createChatError, toChatErrorResponse } from '../../src/api/errors/chatErrorResponse.js';
import { createChatHistoryService } from '../../src/lobby/chat/chatHistoryService.js';
import { createChatIdempotencyStore } from '../../src/lobby/chat/chatIdempotencyStore.js';
import { createChatModerationService } from '../../src/lobby/chat/chatModerationService.js';
import {
  createChatPolicyService,
  DEFAULT_CHAT_POLICY
} from '../../src/lobby/chat/chatPolicy.js';
import { createChatRateLimiter } from '../../src/lobby/chat/chatRateLimiter.js';
import { CHAT_PERMISSION_STATE, cloneChatValue } from '../../src/lobby/chat/chatTypes.js';
import { createLobbyChatRealtimePublisher } from '../../src/realtime/lobby/index.js';
import { createFakeClock } from '../helpers/test-app.js';

test('chat policy service exposes defaults, resolves participant state, and rejects unsupported permissions', () => {
  const clock = createFakeClock('2026-03-16T18:00:00.000Z');
  const service = createChatPolicyService({
    clock
  });
  const registeredParticipant = {
    accountId: 'account-1',
    participantId: 'participant-1',
    playerId: 'account:account-1'
  };
  const guestParticipant = {
    accountId: null,
    participantId: 'participant-2',
    playerId: 'guest:guest-1'
  };

  assert.deepEqual(service.getLobbyPolicy('LOBBY-1'), DEFAULT_CHAT_POLICY);
  assert.deepEqual(service.setLobbyPolicy('LOBBY-1', { moderationEnabled: false }), {
    ...DEFAULT_CHAT_POLICY,
    moderationEnabled: false
  });
  assert.deepEqual(service.resolveParticipationState({
    lobbyId: 'LOBBY-1',
    participant: registeredParticipant
  }), {
    canSendMessages: true,
    canViewHistory: true,
    lobbyId: 'LOBBY-1',
    permission: CHAT_PERMISSION_STATE.ALLOWED,
    playerId: 'account:account-1',
    role: 'registered_user',
    updatedAt: null
  });

  service.setParticipationPermission({
    lobbyId: 'LOBBY-1',
    participantId: 'participant-2',
    permission: CHAT_PERMISSION_STATE.BANNED
  });
  assert.deepEqual(service.resolveParticipationState({
    lobbyId: 'LOBBY-1',
    participant: guestParticipant
  }), {
    canSendMessages: false,
    canViewHistory: false,
    lobbyId: 'LOBBY-1',
    permission: CHAT_PERMISSION_STATE.BANNED,
    playerId: 'guest:guest-1',
    role: 'guest_user',
    updatedAt: clock.now().toISOString()
  });

  assert.throws(
    () =>
      service.setParticipationPermission({
        lobbyId: 'LOBBY-1',
        participantId: 'participant-2',
        permission: 'spectator'
      }),
    /Unsupported chat permission state/
  );

  service.clearLobby('LOBBY-1');
  assert.deepEqual(service.getLobbyPolicy('LOBBY-1'), DEFAULT_CHAT_POLICY);
});

test('chat rate limiter opens new windows, enforces cooldown, and resets after expiry', () => {
  const clock = createFakeClock('2026-03-16T18:00:00.000Z');
  const limiter = createChatRateLimiter({
    clock
  });

  for (let index = 0; index < 5; index += 1) {
    const result = limiter.consume({
      lobbyId: 'LOBBY-1',
      playerId: 'player-1'
    });
    assert.equal(result.allowed, true);
  }

  const limited = limiter.consume({
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  });
  assert.equal(limited.allowed, false);
  assert.equal(limited.retryAfterSeconds, 15);
  assert.equal(typeof limited.state.cooldownEndsAt, 'string');

  const stillLimited = limiter.consume({
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  });
  assert.equal(stillLimited.allowed, false);

  clock.advanceByMilliseconds(16_000);
  const allowedAgain = limiter.consume({
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  });
  assert.equal(allowedAgain.allowed, true);

  limiter.clearLobby('LOBBY-1');
  assert.equal(limiter.getState({ lobbyId: 'LOBBY-1', playerId: 'player-1' }), null);
  assert.deepEqual(limiter.listStates(), []);
});

test('chat idempotency store queues retries and updates sent, failed, and expired states', () => {
  const store = createChatIdempotencyStore();
  store.recordAccepted({
    clientMessageId: 'msg-accepted',
    content: 'accepted',
    lobbyId: 'LOBBY-1',
    messageId: 'message-1',
    playerId: 'player-1',
    submittedAt: '2026-03-16T18:00:00.000Z'
  });
  assert.equal(
    store.getRecord({
      clientMessageId: 'msg-accepted',
      lobbyId: 'LOBBY-1',
      playerId: 'player-1'
    }).resultMessageId,
    'message-1'
  );

  store.queueRetry({
    clientMessageId: 'msg-queued',
    content: 'queued',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1',
    queuedAt: '2026-03-16T18:00:01.000Z'
  });
  assert.equal(
    store.listQueuedRetries({
      lobbyId: 'LOBBY-1',
      playerId: 'player-1'
    }).length,
    1
  );

  store.markRetryFailed({
    clientMessageId: 'msg-queued',
    failureReason: 'CHAT_LOCKED',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  });
  assert.equal(
    store.getRecord({
      clientMessageId: 'msg-queued',
      lobbyId: 'LOBBY-1',
      playerId: 'player-1'
    }).queuedRetry.failureReason,
    'CHAT_LOCKED'
  );

  store.queueRetry({
    clientMessageId: 'msg-sent',
    content: 'queued',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1',
    queuedAt: '2026-03-16T18:00:02.000Z'
  });
  store.markRetrySent({
    clientMessageId: 'msg-sent',
    lobbyId: 'LOBBY-1',
    messageId: 'message-2',
    playerId: 'player-1'
  });
  assert.equal(
    store.getRecord({
      clientMessageId: 'msg-sent',
      lobbyId: 'LOBBY-1',
      playerId: 'player-1'
    }).queuedRetry.retryStatus,
    'sent'
  );

  store.queueRetry({
    clientMessageId: 'msg-expired',
    content: 'queued',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1',
    queuedAt: '2026-03-16T18:00:03.000Z'
  });
  store.markRetryExpired({
    clientMessageId: 'msg-expired',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  });
  assert.equal(
    store.getRecord({
      clientMessageId: 'msg-expired',
      lobbyId: 'LOBBY-1',
      playerId: 'player-1'
    }).queuedRetry.retryStatus,
    'expired'
  );

  store.clearLobby('LOBBY-1');
  assert.deepEqual(store.listRecords(), []);
});

test('chat history service appends ordered messages, enforces limits, and simulates history failures', () => {
  const clock = createFakeClock('2026-03-16T18:00:00.000Z');
  const testControls = {
    chatHistoryFailuresRemaining: 1
  };
  const historyService = createChatHistoryService({
    clock,
    historyLimit: 2,
    testControls
  });

  historyService.appendMessage({
    clientMessageId: 'msg-1',
    content: 'one',
    lobbyId: 'LOBBY-1',
    senderDisplayName: 'Host',
    senderId: 'player-1'
  });
  historyService.appendMessage({
    clientMessageId: 'msg-2',
    content: 'two',
    lobbyId: 'LOBBY-1',
    senderDisplayName: 'Host',
    senderId: 'player-1'
  });
  const third = historyService.appendMessage({
    clientMessageId: 'msg-3',
    content: 'three',
    lobbyId: 'LOBBY-1',
    senderDisplayName: 'Host',
    senderId: 'player-1'
  });
  assert.equal(third.deliverySequence, 3);

  assert.equal(historyService.getMessageById({
    lobbyId: 'LOBBY-1',
    messageId: third.messageId
  }).content, 'three');
  assert.equal(historyService.getMessageById({
    lobbyId: 'LOBBY-1',
    messageId: 'missing'
  }), null);

  assert.throws(
    () =>
      historyService.getHistory({
        lobbyId: 'LOBBY-1'
      }),
    /Recent lobby chat is unavailable right now/
  );

  assert.deepEqual(historyService.getHistory({
    lobbyId: 'LOBBY-1'
  }).messages.map((message) => message.clientMessageId), ['msg-2', 'msg-3']);

  assert.equal(historyService.lockLobby({
    lobbyId: 'LOBBY-1'
  }).status, 'locked');
  assert.equal(historyService.clearLobby({
    lobbyId: 'LOBBY-1'
  }).status, 'ended');
});

test('chat moderation service validates payloads, blocks configured terms, and fails closed when unavailable', () => {
  const unavailableControls = {
    chatModerationUnavailableRemaining: 1
  };
  const moderationService = createChatModerationService({
    blockedTerms: ['slur'],
    chatErrorCatalog: createChatError,
    testControls: unavailableControls
  });

  assert.deepEqual(
    moderationService.normalizeSubmission({
      clientMessageId: ' client-1 ',
      content: ' hello world '
    }),
    {
      clientMessageId: 'client-1',
      content: 'hello world'
    }
  );

  for (const payload of [
    {
      clientMessageId: '',
      content: 'hello',
      errorCode: 'CHAT_CLIENT_MESSAGE_ID_INVALID'
    },
    {
      clientMessageId: 'valid',
      content: '',
      errorCode: 'CHAT_MESSAGE_EMPTY'
    },
    {
      clientMessageId: 'valid',
      content: 'x'.repeat(501),
      errorCode: 'CHAT_MESSAGE_TOO_LONG'
    },
    {
      clientMessageId: 'valid',
      content: 'bad\u0007value',
      errorCode: 'CHAT_MESSAGE_UNSUPPORTED_CHARACTERS'
    }
  ]) {
    assert.throws(
      () =>
        moderationService.normalizeSubmission({
          clientMessageId: payload.clientMessageId,
          content: payload.content
        }),
      (error) => error.errorCode === payload.errorCode
    );
  }

  assert.throws(
    () =>
      moderationService.evaluateMessage({
        content: 'hello'
      }),
    (error) => error.errorCode === 'CHAT_MODERATION_UNAVAILABLE'
  );
  assert.deepEqual(
    moderationService.evaluateMessage({
      content: 'contains slur'
    }),
    {
      allowed: false,
      matchedTerm: 'slur'
    }
  );
  assert.deepEqual(
    moderationService.evaluateMessage({
      content: 'clean text'
    }),
    {
      allowed: true
    }
  );
});

test('chat error helpers and realtime publisher expose stable cloned contracts', () => {
  const apiError = createChatError('CHAT_RATE_LIMITED', {
    cooldownEndsAt: '2026-03-16T18:00:15.000Z',
    details: {
      rateLimitMaxMessages: 5
    },
    retryAfterSeconds: 15
  });
  assert.deepEqual(toChatErrorResponse(apiError), {
    body: {
      category: 'rate_limit',
      cooldownEndsAt: '2026-03-16T18:00:15.000Z',
      details: {
        rateLimitMaxMessages: 5
      },
      errorCode: 'CHAT_RATE_LIMITED',
      message: 'Slow down. Try again in 15s.',
      retryAfterSeconds: 15,
      retryable: true
    },
    status: 429
  });
  assert.deepEqual(toChatErrorResponse(new Error('boom')), {
    body: {
      category: 'dependency',
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'The server could not complete the request.',
      retryable: false
    },
    status: 500
  });

  const publisher = createLobbyChatRealtimePublisher();
  const receivedEvents = [];
  const unsubscribe = publisher.subscribe('LOBBY-1', (event) => {
    receivedEvents.push(event);
  });
  const published = publisher.publish({
    eventType: 'lobby.chat.message',
    lobbyId: 'LOBBY-1',
    payload: {
      lobbyId: 'LOBBY-1',
      message: {
        messageId: 'message-1'
      }
    }
  });
  published.payload.message.messageId = 'mutated';
  unsubscribe();
  publisher.publish({
    eventType: 'lobby.chat.message',
    lobbyId: 'LOBBY-1',
    payload: {
      lobbyId: 'LOBBY-1',
      message: {
        messageId: 'message-2'
      }
    }
  });

  assert.equal(receivedEvents.length, 1);
  assert.equal(receivedEvents[0].payload.message.messageId, 'message-1');
  assert.equal(publisher.listPublishedEvents('LOBBY-1').length, 2);
  assert.deepEqual(cloneChatValue({
    ok: true
  }), {
    ok: true
  });
});
