/* Purpose: Orchestrate lobby-chat history, validation, dedupe, moderation, and reconnect resend logic. */
import { randomUUID } from 'node:crypto';
import { createChatError } from '../../api/errors/chatErrorResponse.js';
import {
  CHAT_PERMISSION_STATE,
  CHAT_STREAM_STATUS,
  CHAT_SUBMISSION_STATUS
} from './chatTypes.js';
import { resolveRegisteredPlayerDisplayName } from '../../services/registeredPlayerDisplayName.js';

function getSenderId(participant) {
  return participant.playerId ?? participant.accountId ?? participant.participantId;
}

function getSenderDisplayName(participant, playerAccountModel) {
  return (
    participant.playerLabel ??
    participant.displayName ??
    (participant.accountId
      ? resolveRegisteredPlayerDisplayName({
          accountId: participant.accountId,
          fallback: 'Registered player',
          playerAccountModel
        })
      : null) ??
    'Unknown player'
  );
}

/**
 * Create the lobby-chat send service.
 * @param {{
 *   chatHistoryService: ReturnType<import('./chatHistoryService.js').createChatHistoryService>,
 *   chatIdempotencyStore: ReturnType<import('./chatIdempotencyStore.js').createChatIdempotencyStore>,
 *   chatMetrics: ReturnType<import('./chatMetrics.js').createChatMetrics>,
 *   chatModerationAuditStore: ReturnType<import('./chatModerationAuditStore.js').createChatModerationAuditStore>,
 *   chatModerationService: ReturnType<import('./chatModerationService.js').createChatModerationService>,
 *   chatPolicyService: ReturnType<import('./chatPolicy.js').createChatPolicyService>,
 *   chatRateLimiter: ReturnType<import('./chatRateLimiter.js').createChatRateLimiter>,
 *   clock?: { now: () => Date },
 *   lobbyChatRealtimePublisher?: ReturnType<import('../../realtime/lobby/index.js').createLobbyChatRealtimePublisher>,
 *   matchRuntimeService?: ReturnType<import('../../services/validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   lobbyRepository: ReturnType<import('../../services/lobbyRepository.js').createLobbyRepository>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null }
 * }} options
 */
export function createChatSendService({
  chatHistoryService,
  chatIdempotencyStore,
  chatMetrics,
  chatModerationAuditStore,
  chatModerationService,
  chatPolicyService,
  chatRateLimiter,
  clock = { now: () => new Date() },
  lobbyChatRealtimePublisher = null,
  matchRuntimeService = {
    getMatch() {
      return null;
    }
  },
  lobbyRepository,
  playerAccountModel = {
    findById() {
      return null;
    }
  }
}) {
  function ensureLobbyParticipant({ lobbyId, participant }) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby) {
      throw createChatError('CHAT_NOT_FOUND');
    }

    const activeParticipant = lobby.participants.find(
      (entry) => entry.participantId === participant.participantId && !entry.removedAt
    );
    if (!activeParticipant) {
      throw createChatError('CHAT_NOT_FOUND');
    }

    return {
      lobby,
      participant: activeParticipant
    };
  }

  function ensureHistoryAvailable(lobbyId) {
    try {
      return chatHistoryService.getHistory({
        lobbyId
      });
    } catch (error) {
      if (error?.code === 'CHAT_HISTORY_UNAVAILABLE') {
        throw createChatError('CHAT_HISTORY_UNAVAILABLE', {
          details: {
            operation: 'history'
          }
        });
      }

      throw error;
    }
  }

  function ensureParticipationState({ lobbyId, participant }) {
    return chatPolicyService.resolveParticipationState({
      lobbyId,
      participant
    });
  }

  function lockLobbyChat(lobbyId) {
    const stream = chatHistoryService.getStream(lobbyId);
    if (stream.status === CHAT_STREAM_STATUS.LOCKED) {
      return stream;
    }

    const lockedStream = chatHistoryService.lockLobby({
      lobbyId
    });
    lobbyChatRealtimePublisher?.publish({
      eventType: 'lobby.chat.locked',
      lobbyId,
      payload: {
        chatState: 'locked',
        lobbyId,
        message: 'Lobby chat is locked for this match.'
      }
    });
    return lockedStream;
  }

  function unlockLobbyChat(lobbyId) {
    const stream = chatHistoryService.getStream(lobbyId);
    if (stream.status !== CHAT_STREAM_STATUS.LOCKED) {
      return stream;
    }

    return chatHistoryService.activateLobby({
      lobbyId
    });
  }

  function syncStreamState(lobby) {
    if (lobby.status === 'expired') {
      return chatHistoryService.clearLobby({
        lobbyId: lobby.lobbyId
      });
    }

    if (lobby.matchStartedAt) {
      const runtimeMatch = matchRuntimeService.getMatch(lobby.lobbyId);
      if (runtimeMatch?.status === 'completed') {
        return unlockLobbyChat(lobby.lobbyId);
      }

      return lockLobbyChat(lobby.lobbyId);
    }

    return unlockLobbyChat(lobby.lobbyId);
  }

  function assertChatEnabled(policy) {
    if (!policy.chatEnabled) {
      throw createChatError('CHAT_DISABLED', {
        details: {
          chatState: 'disabled'
        }
      });
    }
  }

  function assertHistoryAccess(participation) {
    if (!participation.canViewHistory) {
      throw createChatError('CHAT_HISTORY_FORBIDDEN', {
        details: {
          permissionState: participation.permission
        }
      });
    }
  }

  function assertSendAccess(participation) {
    if (participation.permission === CHAT_PERMISSION_STATE.MUTED) {
      throw createChatError('CHAT_SEND_MUTED', {
        details: {
          permissionState: participation.permission
        }
      });
    }

    if (participation.permission === CHAT_PERMISSION_STATE.BANNED) {
      throw createChatError('CHAT_SEND_BANNED', {
        details: {
          permissionState: participation.permission
        }
      });
    }
  }

  function assertSendableStream(policy, stream) {
    assertChatEnabled(policy);
    if ([CHAT_STREAM_STATUS.ENDED, CHAT_STREAM_STATUS.LOCKED].includes(stream.status)) {
      throw createChatError('CHAT_LOCKED', {
        details: {
          chatState: 'locked'
        }
      });
    }
  }

  return {
    endLobby({ lobbyId }) {
      chatHistoryService.clearLobby({
        lobbyId
      });
      chatIdempotencyStore.clearLobby(lobbyId);
      chatPolicyService.clearLobby(lobbyId);
      chatRateLimiter.clearLobby(lobbyId);
    },
    flushQueuedRetries({ lobbyId, participant }) {
      const { participant: activeParticipant } = ensureLobbyParticipant({
        lobbyId,
        participant
      });
      const playerId = getSenderId(activeParticipant);
      const queuedRetries = chatIdempotencyStore.listQueuedRetries({
        lobbyId,
        playerId
      });

      return queuedRetries.map((retry) => {
        try {
          const result = this.sendMessage({
            clientMessageId: retry.clientMessageId,
            content: retry.content,
            lobbyId,
            participant: activeParticipant
          });

          if (result.kind === 'accepted') {
            chatIdempotencyStore.markRetrySent({
              clientMessageId: retry.clientMessageId,
              lobbyId,
              messageId: result.message.messageId,
              playerId
            });
          }

          return result;
        } catch (error) {
          chatIdempotencyStore.markRetryFailed({
            clientMessageId: retry.clientMessageId,
            failureReason: error.errorCode ?? 'unknown',
            lobbyId,
            playerId
          });
          chatMetrics.recordResendFailure({
            clientMessageId: retry.clientMessageId,
            errorCode: error.errorCode ?? 'unknown',
            lobbyId,
            playerId
          });
          return {
            clientMessageId: retry.clientMessageId,
            error,
            kind: 'error'
          };
        }
      });
    },
    getHistory({ lobbyId, participant }) {
      const { lobby, participant: activeParticipant } = ensureLobbyParticipant({
        lobbyId,
        participant
      });
      const policy = chatPolicyService.getLobbyPolicy(lobbyId);
      const participation = ensureParticipationState({
        lobbyId,
        participant: activeParticipant
      });

      syncStreamState(lobby);
      assertHistoryAccess(participation);

      const history = ensureHistoryAvailable(lobbyId);
      return {
        historyLimit: policy.historyLimit,
        lobbyId,
        messages: history.messages
      };
    },
    queueReconnectMessage({ clientMessageId, content, lobbyId, participant }) {
      const { lobby, participant: activeParticipant } = ensureLobbyParticipant({
        lobbyId,
        participant
      });
      const policy = chatPolicyService.getLobbyPolicy(lobbyId);
      const participation = ensureParticipationState({
        lobbyId,
        participant: activeParticipant
      });
      const stream = syncStreamState(lobby);

      assertSendAccess(participation);
      assertSendableStream(policy, stream);

      const normalizedSubmission = chatModerationService.normalizeSubmission({
        clientMessageId,
        content
      });
      const playerId = getSenderId(activeParticipant);
      const existingRecord = chatIdempotencyStore.getRecord({
        clientMessageId: normalizedSubmission.clientMessageId,
        lobbyId,
        playerId
      });
      if (existingRecord?.status === CHAT_SUBMISSION_STATUS.ACCEPTED) {
        return {
          clientMessageId: normalizedSubmission.clientMessageId,
          duplicate: true,
          existingMessage: chatHistoryService.getMessageById({
            lobbyId,
            messageId: existingRecord.resultMessageId
          }),
          kind: 'duplicate'
        };
      }

      chatIdempotencyStore.queueRetry({
        clientMessageId: normalizedSubmission.clientMessageId,
        content: normalizedSubmission.content,
        lobbyId,
        playerId,
        queuedAt: clock.now().toISOString()
      });
      return {
        clientMessageId: normalizedSubmission.clientMessageId,
        kind: 'queued',
        queued: true
      };
    },
    sendMessage({ clientMessageId, content, lobbyId, participant }) {
      const startedAt = clock.now();
      const { lobby, participant: activeParticipant } = ensureLobbyParticipant({
        lobbyId,
        participant
      });
      const policy = chatPolicyService.getLobbyPolicy(lobbyId);
      const stream = syncStreamState(lobby);
      const participation = ensureParticipationState({
        lobbyId,
        participant: activeParticipant
      });

      assertSendAccess(participation);
      assertSendableStream(policy, stream);

      const normalizedSubmission = chatModerationService.normalizeSubmission({
        clientMessageId,
        content
      });
      const playerId = getSenderId(activeParticipant);
      const existingRecord = chatIdempotencyStore.getRecord({
        clientMessageId: normalizedSubmission.clientMessageId,
        lobbyId,
        playerId
      });

      if (existingRecord?.status === CHAT_SUBMISSION_STATUS.ACCEPTED && existingRecord.resultMessageId) {
        return {
          clientMessageId: normalizedSubmission.clientMessageId,
          duplicate: true,
          existingMessage: chatHistoryService.getMessageById({
            lobbyId,
            messageId: existingRecord.resultMessageId
          }),
          kind: 'duplicate'
        };
      }

      const rateLimitResult = chatRateLimiter.consume({
        lobbyId,
        playerId
      });
      if (!rateLimitResult.allowed) {
        chatMetrics.recordRateLimit({
          cooldownEndsAt: rateLimitResult.state.cooldownEndsAt,
          lobbyId,
          playerId,
          retryAfterSeconds: rateLimitResult.retryAfterSeconds
        });
        throw createChatError('CHAT_RATE_LIMITED', {
          cooldownEndsAt: rateLimitResult.state.cooldownEndsAt,
          details: {
            rateLimitMaxMessages: policy.rateLimitMaxMessages,
            rateLimitWindowSeconds: policy.rateLimitWindowSeconds
          },
          retryAfterSeconds: rateLimitResult.retryAfterSeconds
        });
      }

      if (policy.moderationEnabled) {
        const moderationResult = chatModerationService.evaluateMessage({
          content: normalizedSubmission.content
        });
        if (!moderationResult.allowed) {
          chatModerationAuditStore.record({
            blockedAt: startedAt.toISOString(),
            clientMessageId: normalizedSubmission.clientMessageId,
            lobbyId,
            matchedTerm: moderationResult.matchedTerm,
            playerId,
            reason: 'blocked'
          });
          chatMetrics.recordModerationBlock({
            lobbyId,
            matchedTerm: moderationResult.matchedTerm,
            playerId
          });
          throw createChatError('CHAT_MESSAGE_BLOCKED', {
            details: {
              matchedTerm: moderationResult.matchedTerm,
              moderationState: 'blocked'
            }
          });
        }
      }

      const message = chatHistoryService.appendMessage({
        clientMessageId: normalizedSubmission.clientMessageId,
        content: normalizedSubmission.content,
        createdAt: clock.now().toISOString(),
        lobbyId,
        messageId: `message-${randomUUID()}`,
        senderDisplayName: getSenderDisplayName(activeParticipant, playerAccountModel),
        senderId: playerId
      });
      chatIdempotencyStore.recordAccepted({
        clientMessageId: normalizedSubmission.clientMessageId,
        content: normalizedSubmission.content,
        lobbyId,
        messageId: message.messageId,
        playerId,
        submittedAt: startedAt.toISOString()
      });
      chatMetrics.recordDeliveryLatency({
        deliverySequence: message.deliverySequence,
        latencyMilliseconds: Math.max(clock.now().getTime() - startedAt.getTime(), 0),
        lobbyId,
        messageId: message.messageId
      });
      lobbyChatRealtimePublisher?.publish({
        eventType: 'lobby.chat.message',
        lobbyId,
        payload: {
          lobbyId,
          message
        }
      });

      return {
        kind: 'accepted',
        message
      };
    }
  };
}
