/* Purpose: Close the remaining UC-23 backend coverage gaps for guards, controllers, resend failures, and socket errors. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createChatError, toChatErrorResponse } from '../../src/api/errors/chatErrorResponse.js';
import { createPostLobbyChatMessageHandler } from '../../src/api/lobby/lobbyChatController.js';
import { createRequireLobbyParticipant } from '../../src/auth/requireLobbyParticipant.js';
import { GUEST_SESSION_STATUS } from '../../src/models/guest/guestSessionModel.js';
import { ROLES } from '../../src/security/roles.js';
import { createChatHistoryService } from '../../src/lobby/chat/chatHistoryService.js';
import { createChatIdempotencyStore } from '../../src/lobby/chat/chatIdempotencyStore.js';
import { createChatMetrics } from '../../src/lobby/chat/chatMetrics.js';
import { createChatModerationAuditStore } from '../../src/lobby/chat/chatModerationAuditStore.js';
import { createChatModerationService } from '../../src/lobby/chat/chatModerationService.js';
import { createChatPolicyService } from '../../src/lobby/chat/chatPolicy.js';
import { createChatRateLimiter } from '../../src/lobby/chat/chatRateLimiter.js';
import { createChatSendService } from '../../src/lobby/chat/chatSendService.js';
import { CHAT_PERMISSION_STATE, cloneChatValue } from '../../src/lobby/chat/chatTypes.js';
import { createLobbyChatRealtimePublisher, createLobbyChatSocket } from '../../src/realtime/lobby/index.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

function createLobbyRecord({ lobbyId = 'LOBBY-1', participants = [], status = 'open' } = {}) {
  return {
    allowLateJoin: true,
    hostAccountId: participants[0]?.accountId ?? 'account-host',
    hostParticipantId: participants[0]?.participantId ?? 'participant-host',
    inviteCode: `invite-${lobbyId}`,
    inviteExpiresAt: '2026-03-16T19:00:00.000Z',
    inviteLink: `https://example.com/lobbies/${lobbyId}`,
    lobbyId,
    matchStartedAt: null,
    participants,
    settings: {
      maxPlayers: 4
    },
    status,
    visibility: 'private'
  };
}

function createChatSendFixture({ matchRuntimeService } = {}) {
  const clock = createFakeClock('2026-03-16T18:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  const participant = {
    accountId: 'account-1',
    participantId: 'participant-1',
    playerId: 'account:account-1',
    playerLabel: 'Host Player',
    role: ROLES.REGISTERED_USER
  };

  lobbyRepository.seedLobby(createLobbyRecord({
    participants: [participant]
  }));

  const chatHistoryService = createChatHistoryService({
    clock
  });
  const chatIdempotencyStore = createChatIdempotencyStore();
  const chatMetrics = createChatMetrics();
  const chatModerationAuditStore = createChatModerationAuditStore();
  const chatModerationService = createChatModerationService({
    chatErrorCatalog: createChatError
  });
  const chatPolicyService = createChatPolicyService({
    clock
  });
  const chatRateLimiter = createChatRateLimiter({
    clock
  });
  const lobbyChatRealtimePublisher = createLobbyChatRealtimePublisher();
  const chatSendService = createChatSendService({
    chatHistoryService,
    chatIdempotencyStore,
    chatMetrics,
    chatModerationAuditStore,
    chatModerationService,
    chatPolicyService,
    chatRateLimiter,
    clock,
    lobbyChatRealtimePublisher,
    matchRuntimeService,
    lobbyRepository
  });

  return {
    chatHistoryService,
    chatIdempotencyStore,
    chatMetrics,
    chatPolicyService,
    chatSendService,
    clock,
    lobbyRepository,
    participant
  };
}

test('chat utility edge cases cover unsupported payloads, cleanup helpers, and explicit role inference', () => {
  const clock = createFakeClock('2026-03-16T18:00:00.000Z');
  const historyService = createChatHistoryService({
    clock
  });
  const idempotencyStore = createChatIdempotencyStore();
  const metrics = createChatMetrics();
  const moderationAuditStore = createChatModerationAuditStore();
  const moderationService = createChatModerationService({
    chatErrorCatalog: createChatError
  });
  const policyService = createChatPolicyService({
    clock
  });

  assert.throws(() => createChatError('CHAT_UNKNOWN_CODE'), /Unknown chat error code/u);
  assert.equal(cloneChatValue(undefined), undefined);
  assert.equal(
    toChatErrorResponse(new ApiError({
      errorCode: 'CHAT_LOCKED',
      message: 'locked',
      status: 423
    })).body.category,
    'dependency'
  );

  historyService.clearLobby({
    lobbyId: 'LOBBY-1'
  });
  assert.equal(historyService.lockLobby({
    lobbyId: 'LOBBY-1'
  }).status, 'ended');
  assert.equal(historyService.getStream('LOBBY-1').status, 'ended');

  assert.equal(idempotencyStore.markRetryExpired({
    clientMessageId: 'missing',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  }), null);
  assert.equal(idempotencyStore.markRetryFailed({
    clientMessageId: 'missing',
    failureReason: 'CHAT_LOCKED',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  }), null);
  assert.equal(idempotencyStore.markRetrySent({
    clientMessageId: 'missing',
    lobbyId: 'LOBBY-1',
    messageId: 'message-1',
    playerId: 'player-1'
  }), null);

  metrics.recordResendFailure({
    clientMessageId: 'retry-1',
    errorCode: 'CHAT_SEND_MUTED',
    lobbyId: 'LOBBY-1',
    playerId: 'player-1'
  });
  assert.equal(metrics.listEvents()[0].type, 'reconnect_resend_failure');

  moderationAuditStore.record({
    clientMessageId: 'blocked-1'
  });
  moderationAuditStore.clear();
  assert.deepEqual(moderationAuditStore.listEntries(), []);

  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 7,
        content: 'hello'
      }),
    (error) => error.errorCode === 'CHAT_CLIENT_MESSAGE_ID_INVALID'
  );
  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 'message-1',
        content: 42
      }),
    (error) => error.errorCode === 'CHAT_MESSAGE_EMPTY'
  );
  assert.throws(
    () =>
      moderationService.normalizeSubmission({
        clientMessageId: 'message-2',
        content: 'bad\u007fvalue'
      }),
    (error) => error.errorCode === 'CHAT_MESSAGE_UNSUPPORTED_CHARACTERS'
  );

  policyService.setParticipationPermission({
    lobbyId: 'LOBBY-1',
    participantId: 'participant-1',
    permission: CHAT_PERMISSION_STATE.MUTED,
    role: ROLES.ADMIN
  });
  assert.equal(
    policyService.resolveParticipationState({
      lobbyId: 'LOBBY-1',
      participant: {
        participantId: 'participant-1'
      }
    }).role,
    ROLES.ADMIN
  );
});

test('requireLobbyParticipant resolves account and guest participants and rejects missing auth, lobbies, and participants', async () => {
  const { context } = createTestApp();
  const lobbyRepository = createLobbyRepository();
  const account = await seedRegisteredAccount(context, {
    suffix: 'chat-guard-host'
  });
  const otherAccount = await seedRegisteredAccount(context, {
    suffix: 'chat-guard-other'
  });
  const registeredSession = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'session-chat-guard-host'
  });
  const invalidRoleSession = seedSession(context, {
    accountId: account.accountId,
    role: 'spectator',
    sessionId: 'session-chat-guard-invalid-role'
  });
  const inactiveSession = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'session-chat-guard-inactive',
    status: 'terminated'
  });
  const otherSession = seedSession(context, {
    accountId: otherAccount.accountId,
    sessionId: 'session-chat-guard-other'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-chat-guard'
  });

  const guard = createRequireLobbyParticipant({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    guestSessionModel: context.models.guestSessionModel,
    lobbyRepository,
    playerAccountModel: {
      findById(accountId) {
        if (accountId === account.accountId) {
          return {
            username: 'registered_player'
          };
        }

        return null;
      }
    }
  });

  lobbyRepository.seedLobby(createLobbyRecord({
    participants: [
      {
        accountId: account.accountId,
        participantId: 'participant-registered',
        playerId: 'account:stale-player-id',
        playerLabel: 'Registered Player',
        role: ROLES.REGISTERED_USER
      },
      {
        accountId: null,
        participantId: 'participant-guest',
        playerId: `guest:${guestSession.guestSessionId}`,
        playerLabel: guestSession.playerState.displayAlias,
        role: ROLES.GUEST_USER
      }
    ]
  }));

  const registeredRequest = createMockRequest({
    headers: {
      'x-session-id': registeredSession.sessionId
    }
  });
  registeredRequest.params = {
    lobbyId: 'LOBBY-1'
  };

  let middlewareError = 'unset';
  guard.requireLobbyParticipant()(registeredRequest, createMockResponse(), (error) => {
    middlewareError = error ?? null;
  });
  assert.equal(middlewareError, null);
  assert.equal(registeredRequest.lobbyChatContext.participant.participantId, 'participant-registered');
  assert.equal(registeredRequest.lobbyChatContext.player.displayName, 'registered_player');

  const guestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': ROLES.GUEST_USER
    }
  });
  guestRequest.params = {
    lobbyId: 'LOBBY-1'
  };

  middlewareError = 'unset';
  guard.requireLobbyParticipant()(guestRequest, createMockResponse(), (error) => {
    middlewareError = error ?? null;
  });
  assert.equal(middlewareError, null);
  assert.equal(guestRequest.lobbyChatContext.player.guestSessionId, guestSession.guestSessionId);

  context.models.guestSessionModel.update(guestSession.guestSessionId, (currentSession) => ({
    ...currentSession,
    playerState: {
      ...currentSession.playerState,
      displayAlias: null
    }
  }));

  const fallbackGuestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': ROLES.GUEST_USER
    }
  });
  fallbackGuestRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(fallbackGuestRequest, createMockResponse(), (error) => {
    middlewareError = error ?? null;
  });
  assert.equal(middlewareError, null);
  assert.equal(
    fallbackGuestRequest.lobbyChatContext.player.displayName,
    `Guest-${guestSession.guestSessionId.slice(-6)}`
  );

  const missingAuthRequest = createMockRequest();
  missingAuthRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(missingAuthRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_UNAUTHENTICATED');

  const invalidRoleRequest = createMockRequest({
    headers: {
      'x-session-id': invalidRoleSession.sessionId
    }
  });
  invalidRoleRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(invalidRoleRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_UNAUTHENTICATED');

  const inactiveRequest = createMockRequest({
    headers: {
      'x-session-id': inactiveSession.sessionId
    }
  });
  inactiveRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(inactiveRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_UNAUTHENTICATED');

  const missingGuestSessionRequest = createMockRequest({
    headers: {
      'x-player-role': ROLES.GUEST_USER
    }
  });
  missingGuestSessionRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(missingGuestSessionRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_UNAUTHENTICATED');

  context.models.guestSessionModel.update(guestSession.guestSessionId, (currentSession) => ({
    ...currentSession,
    status: GUEST_SESSION_STATUS.TERMINATED
  }));

  const terminatedGuestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': ROLES.GUEST_USER
    }
  });
  terminatedGuestRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(terminatedGuestRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_UNAUTHENTICATED');

  const missingLobbyRequest = createMockRequest({
    headers: {
      'x-session-id': registeredSession.sessionId
    }
  });
  missingLobbyRequest.params = {
    lobbyId: 'missing-lobby'
  };
  guard.requireLobbyParticipant()(missingLobbyRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_NOT_FOUND');

  const missingParticipantRequest = createMockRequest({
    headers: {
      'x-session-id': otherSession.sessionId
    }
  });
  missingParticipantRequest.params = {
    lobbyId: 'LOBBY-1'
  };
  guard.requireLobbyParticipant()(missingParticipantRequest, createMockResponse(), (error) => {
    middlewareError = error;
  });
  assert.equal(middlewareError.errorCode, 'CHAT_NOT_FOUND');
});

test('requireLobbyParticipant uses the default player-account model when none is provided', async () => {
  const { context } = createTestApp();
  const lobbyRepository = createLobbyRepository();
  const account = await seedRegisteredAccount(context, {
    suffix: 'chat-guard-default-account'
  });
  const registeredSession = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'session-chat-guard-default-account'
  });

  const guard = createRequireLobbyParticipant({
    authenticatedSessionModel: context.models.authenticatedSessionModel,
    guestSessionModel: context.models.guestSessionModel,
    lobbyRepository
  });

  lobbyRepository.seedLobby(createLobbyRecord({
    participants: [
      {
        accountId: account.accountId,
        participantId: 'participant-default-account',
        playerId: `account:${account.accountId}`,
        playerLabel: 'Registered Player',
        role: ROLES.REGISTERED_USER
      }
    ]
  }));

  const request = createMockRequest({
    headers: {
      'x-session-id': registeredSession.sessionId
    }
  });
  request.params = {
    lobbyId: 'LOBBY-1'
  };

  let middlewareError = 'unset';
  guard.requireLobbyParticipant()(request, createMockResponse(), (error) => {
    middlewareError = error ?? null;
  });

  assert.equal(middlewareError, null);
  assert.equal(request.lobbyChatContext.player.accountId, account.accountId);
  assert.equal(request.lobbyChatContext.player.displayName, 'Registered player');
});

test('chat send service returns duplicate reconnect results when a message was already delivered', () => {
  const { chatSendService, participant } = createChatSendFixture();

  const accepted = chatSendService.sendMessage({
    clientMessageId: 'duplicate-source',
    content: 'hello lobby',
    lobbyId: 'LOBBY-1',
    participant
  });
  const duplicateReconnect = chatSendService.queueReconnectMessage({
    clientMessageId: 'duplicate-source',
    content: 'hello lobby',
    lobbyId: 'LOBBY-1',
    participant
  });
  assert.equal(duplicateReconnect.kind, 'duplicate');
  assert.equal(duplicateReconnect.existingMessage.messageId, accepted.message.messageId);
});

test('chat send service flush marks failed retries and emits resend diagnostics when replay delivery errors', () => {
  const {
    chatIdempotencyStore,
    chatMetrics,
    chatPolicyService,
    chatSendService,
    participant
  } = createChatSendFixture();

  chatSendService.queueReconnectMessage({
    clientMessageId: 'retry-queued',
    content: 'queued while offline',
    lobbyId: 'LOBBY-1',
    participant
  });
  chatPolicyService.setParticipationPermission({
    lobbyId: 'LOBBY-1',
    participantId: participant.participantId,
    permission: CHAT_PERMISSION_STATE.MUTED
  });

  const flushResults = chatSendService.flushQueuedRetries({
    lobbyId: 'LOBBY-1',
    participant
  });

  assert.equal(flushResults.length, 1);
  assert.equal(flushResults[0].kind, 'error');
  assert.equal(flushResults[0].error.errorCode, 'CHAT_SEND_MUTED');
  assert.equal(
    chatIdempotencyStore.getRecord({
      clientMessageId: 'retry-queued',
      lobbyId: 'LOBBY-1',
      playerId: participant.playerId
    }).queuedRetry.failureReason,
    'CHAT_SEND_MUTED'
  );
  assert.equal(chatMetrics.listEvents().at(-1).type, 'reconnect_resend_failure');
});

test('chat send service falls back to accountId and participantId sender identities and records unknown resend failures', () => {
  const accountFallbackFixture = createChatSendFixture();
  accountFallbackFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    participants: lobby.participants.map((entry) => ({
      ...entry,
      playerId: null
    }))
  }));

  const accountFallbackResult = accountFallbackFixture.chatSendService.sendMessage({
    clientMessageId: 'account-fallback',
    content: 'uses account id',
    lobbyId: 'LOBBY-1',
    participant: {
      ...accountFallbackFixture.participant,
      playerId: null
    }
  });
  assert.equal(accountFallbackResult.message.senderId, accountFallbackFixture.participant.accountId);

  const participantFallbackFixture = createChatSendFixture();
  participantFallbackFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    participants: lobby.participants.map((entry) => ({
      ...entry,
      accountId: null,
      playerId: null,
      role: ROLES.GUEST_USER
    }))
  }));

  const participantFallbackResult = participantFallbackFixture.chatSendService.sendMessage({
    clientMessageId: 'participant-fallback',
    content: 'uses participant id',
    lobbyId: 'LOBBY-1',
    participant: {
      ...participantFallbackFixture.participant,
      accountId: null,
      playerId: null,
      role: ROLES.GUEST_USER
    }
  });
  assert.equal(
    participantFallbackResult.message.senderId,
    participantFallbackFixture.participant.participantId
  );

  const displayNameFallbackFixture = createChatSendFixture();
  displayNameFallbackFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    participants: lobby.participants.map((entry) => ({
      ...entry,
      displayName: 'Public Skater',
      playerLabel: null
    })),
    visibility: 'public'
  }));

  const displayNameFallbackResult = displayNameFallbackFixture.chatSendService.sendMessage({
    clientMessageId: 'display-name-fallback',
    content: 'uses display name',
    lobbyId: 'LOBBY-1',
    participant: {
      ...displayNameFallbackFixture.participant,
      displayName: 'Public Skater',
      playerLabel: null
    }
  });
  assert.equal(displayNameFallbackResult.message.senderDisplayName, 'Public Skater');

  const participantDisplayNameFallbackFixture = createChatSendFixture();
  participantDisplayNameFallbackFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    participants: lobby.participants.map((entry) => ({
      ...entry,
      displayName: null,
      playerLabel: null
    }))
  }));

  const participantDisplayNameFallbackResult =
    participantDisplayNameFallbackFixture.chatSendService.sendMessage({
      clientMessageId: 'participant-display-name-fallback',
      content: 'uses participant display name fallback',
      lobbyId: 'LOBBY-1',
      participant: {
        ...participantDisplayNameFallbackFixture.participant,
        displayName: null,
        playerLabel: null
      }
    });
  assert.equal(
    participantDisplayNameFallbackResult.message.senderDisplayName,
    'Registered player'
  );

  const unknownFailureFixture = createChatSendFixture();
  unknownFailureFixture.chatSendService.queueReconnectMessage({
    clientMessageId: 'retry-unknown',
    content: 'replay later',
    lobbyId: 'LOBBY-1',
    participant: unknownFailureFixture.participant
  });
  unknownFailureFixture.chatSendService.sendMessage = () => {
    throw new Error('boom');
  };

  const flushResults = unknownFailureFixture.chatSendService.flushQueuedRetries({
    lobbyId: 'LOBBY-1',
    participant: unknownFailureFixture.participant
  });

  assert.equal(flushResults[0].error.message, 'boom');
  assert.equal(
    unknownFailureFixture.chatIdempotencyStore.getRecord({
      clientMessageId: 'retry-unknown',
      lobbyId: 'LOBBY-1',
      playerId: unknownFailureFixture.participant.playerId
    }).queuedRetry.failureReason,
    'unknown'
  );
  assert.equal(unknownFailureFixture.chatMetrics.listEvents().at(-1).errorCode, 'unknown');
});

test('chat send service falls back to Unknown player display labels when participant identity labels are missing', () => {
  const fixture = createChatSendFixture();
  fixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    participants: lobby.participants.map((entry) => ({
      ...entry,
      accountId: null,
      displayName: null,
      playerLabel: null,
      role: ROLES.GUEST_USER
    }))
  }));

  const result = fixture.chatSendService.sendMessage({
    clientMessageId: 'unknown-display-name-fallback',
    content: 'fallback sender label',
    lobbyId: 'LOBBY-1',
    participant: {
      ...fixture.participant,
      accountId: null,
      displayName: null,
      playerLabel: null,
      role: ROLES.GUEST_USER
    }
  });

  assert.equal(result.message.senderDisplayName, 'Unknown player');
});

test('chat send service defaults support disabled-chat rejections and lobby cleanup', () => {
  const lobbyRepository = createLobbyRepository();
  const participant = {
    accountId: 'account-default',
    participantId: 'participant-default',
    playerId: 'account:account-default',
    playerLabel: 'Default Clock Host',
    role: ROLES.REGISTERED_USER
  };
  lobbyRepository.seedLobby(createLobbyRecord({
    participants: [participant]
  }));

  const chatHistoryService = createChatHistoryService();
  const chatIdempotencyStore = createChatIdempotencyStore();
  const chatMetrics = createChatMetrics();
  const chatModerationAuditStore = createChatModerationAuditStore();
  const chatModerationService = createChatModerationService({
    chatErrorCatalog: createChatError
  });
  const chatPolicyService = createChatPolicyService();
  const chatRateLimiter = createChatRateLimiter();
  const chatSendService = createChatSendService({
    chatHistoryService,
    chatIdempotencyStore,
    chatMetrics,
    chatModerationAuditStore,
    chatModerationService,
    chatPolicyService,
    chatRateLimiter,
    lobbyRepository
  });

  assert.equal(
    chatSendService.sendMessage({
      clientMessageId: 'default-1',
      content: 'hello default clock',
      lobbyId: 'LOBBY-1',
      participant
    }).kind,
    'accepted'
  );

  chatPolicyService.setParticipationPermission({
    lobbyId: 'LOBBY-1',
    participantId: participant.participantId,
    permission: CHAT_PERMISSION_STATE.ALLOWED
  });
  chatPolicyService.setLobbyPolicy('LOBBY-1', {
    chatEnabled: false
  });

  assert.throws(
    () =>
      chatSendService.sendMessage({
        clientMessageId: 'default-2',
        content: 'blocked by disabled chat',
        lobbyId: 'LOBBY-1',
        participant
      }),
    (error) => error.errorCode === 'CHAT_DISABLED'
  );

  chatSendService.endLobby({
    lobbyId: 'LOBBY-1'
  });

  assert.equal(chatHistoryService.getStream('LOBBY-1').status, 'ended');
  assert.deepEqual(chatIdempotencyStore.listRecords(), []);
  assert.deepEqual(chatRateLimiter.listStates(), []);
  assert.equal(chatPolicyService.getLobbyPolicy('LOBBY-1').chatEnabled, true);
});

test('chat send service reuses locked streams and clears expired lobby history during sync', () => {
  const lockedFixture = createChatSendFixture();
  lockedFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    matchStartedAt: '2026-03-16T18:05:00.000Z'
  }));

  assert.equal(
    lockedFixture.chatSendService.getHistory({
      lobbyId: 'LOBBY-1',
      participant: lockedFixture.participant
    }).messages.length,
    0
  );
  assert.equal(lockedFixture.chatHistoryService.getStream('LOBBY-1').status, 'locked');
  assert.equal(
    lockedFixture.chatSendService.getHistory({
      lobbyId: 'LOBBY-1',
      participant: lockedFixture.participant
    }).messages.length,
    0
  );

  const expiredFixture = createChatSendFixture();
  expiredFixture.chatHistoryService.appendMessage({
    clientMessageId: 'expired-1',
    content: 'should be cleared',
    lobbyId: 'LOBBY-1',
    senderDisplayName: expiredFixture.participant.playerLabel,
    senderId: expiredFixture.participant.playerId
  });
  expiredFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    status: 'expired'
  }));

  assert.deepEqual(
    expiredFixture.chatSendService.getHistory({
      lobbyId: 'LOBBY-1',
      participant: expiredFixture.participant
    }).messages,
    []
  );
  assert.equal(expiredFixture.chatHistoryService.getStream('LOBBY-1').status, 'ended');
});

test('chat send service reactivates locked streams when the authoritative match is completed', () => {
  const fixture = createChatSendFixture({
    matchRuntimeService: {
      getMatch() {
        return {
          status: 'completed'
        };
      }
    }
  });
  fixture.chatHistoryService.lockLobby({
    lobbyId: 'LOBBY-1'
  });
  fixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    matchStartedAt: '2026-03-16T18:05:00.000Z'
  }));

  fixture.chatSendService.getHistory({
    lobbyId: 'LOBBY-1',
    participant: fixture.participant
  });

  assert.equal(fixture.chatHistoryService.getStream('LOBBY-1').status, 'active');
});

test('chat send service reports missing participants and rethrows unexpected history failures', () => {
  const missingFixture = createChatSendFixture();
  assert.throws(
    () =>
      missingFixture.chatSendService.getHistory({
        lobbyId: 'missing-lobby',
        participant: missingFixture.participant
      }),
    (error) => error.errorCode === 'CHAT_NOT_FOUND'
  );

  missingFixture.lobbyRepository.updateLobby('LOBBY-1', (lobby) => ({
    ...lobby,
    participants: lobby.participants.map((entry) => ({
      ...entry,
      removedAt: '2026-03-16T18:10:00.000Z'
    }))
  }));
  assert.throws(
    () =>
      missingFixture.chatSendService.getHistory({
        lobbyId: 'LOBBY-1',
        participant: missingFixture.participant
      }),
    (error) => error.errorCode === 'CHAT_NOT_FOUND'
  );

  const lobbyRepository = createLobbyRepository();
  const participant = {
    accountId: 'account-boom',
    participantId: 'participant-boom',
    playerId: 'account:account-boom',
    playerLabel: 'Boom Player',
    role: ROLES.REGISTERED_USER
  };
  lobbyRepository.seedLobby(createLobbyRecord({
    participants: [participant]
  }));

  const chatSendService = createChatSendService({
    chatHistoryService: {
      getHistory() {
        throw new Error('boom');
      },
      getStream() {
        return {
          status: 'active'
        };
      }
    },
    chatIdempotencyStore: createChatIdempotencyStore(),
    chatMetrics: createChatMetrics(),
    chatModerationAuditStore: createChatModerationAuditStore(),
    chatModerationService: createChatModerationService({
      chatErrorCatalog: createChatError
    }),
    chatPolicyService: createChatPolicyService(),
    chatRateLimiter: createChatRateLimiter(),
    lobbyRepository
  });

  assert.throws(
    () =>
      chatSendService.getHistory({
        lobbyId: 'LOBBY-1',
        participant
      }),
    /boom/u
  );
});

test('chat controller duplicate responses omit existingMessage when replay metadata is unavailable', () => {
  const handler = createPostLobbyChatMessageHandler({
    chatSendService: {
      sendMessage() {
        return {
          clientMessageId: 'client-1',
          duplicate: true,
          kind: 'duplicate'
        };
      }
    }
  });
  const request = createMockRequest({
    body: {
      clientMessageId: 'client-1',
      content: 'hello'
    },
    method: 'POST'
  });
  request.lobbyChatContext = {
    participant: {
      participantId: 'participant-1'
    }
  };
  request.params = {
    lobbyId: 'LOBBY-1'
  };

  const response = createMockResponse();
  let nextError = null;

  handler(request, response, (error) => {
    nextError = error ?? null;
  });

  assert.equal(nextError, null);
  assert.equal(response.statusCode, 409);
  assert.deepEqual(response._getJSONData(), {
    clientMessageId: 'client-1',
    duplicate: true
  });
});

test('lobby chat socket publishes structured errors for history failures before rethrowing', () => {
  const lobbyChatRealtimePublisher = createLobbyChatRealtimePublisher();
  assert.deepEqual(lobbyChatRealtimePublisher.listPublishedEvents('EMPTY-LOBBY'), []);
  const socket = createLobbyChatSocket({
    chatSendService: {
      flushQueuedRetries() {
        return [];
      },
      getHistory() {
        throw createChatError('CHAT_HISTORY_UNAVAILABLE', {
          details: {
            operation: 'history'
          }
        });
      },
      queueReconnectMessage() {
        return {
          kind: 'queued'
        };
      },
      sendMessage() {
        return {
          kind: 'accepted',
          message: {
            messageId: 'message-1'
          }
        };
      }
    },
    lobbyChatRealtimePublisher
  });

  assert.throws(
    () =>
      socket.handleRequestHistory({
        lobbyId: 'LOBBY-1',
        participant: {
          participantId: 'participant-1'
        }
      }),
    (error) => error.errorCode === 'CHAT_HISTORY_UNAVAILABLE'
  );

  assert.deepEqual(lobbyChatRealtimePublisher.listPublishedEvents('LOBBY-1'), [
    {
      eventType: 'lobby.chat.error',
      payload: {
        error: {
          category: 'dependency',
          details: {
            operation: 'history'
          },
          errorCode: 'CHAT_HISTORY_UNAVAILABLE',
          message: 'Recent lobby chat is unavailable right now.',
          retryable: true
        },
        lobbyId: 'LOBBY-1',
        requestType: 'history'
      }
    }
  ]);
});
