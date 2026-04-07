/* Purpose: Orchestrate UC-24 direct-message thread reads, sends, duplicate suppression, local hide, and offline presentation. */
import { createHash } from 'node:crypto';
import {
  createDirectMessage,
  DIRECT_MESSAGE_DELIVERY_STATE
} from '../../models/directMessages/DirectMessage.js';
import { createSendIdempotencyRecord } from '../../models/directMessages/SendIdempotencyRecord.js';
import { createDirectMessageError } from '../../api/directMessages/directMessageErrorPresenter.js';

function hashSubmission(content) {
  return createHash('sha256').update(content).digest('hex');
}

/**
 * Create the direct-message service.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   clock?: { now: () => Date },
 *   db: import('better-sqlite3').Database,
 *   directMessageBroadcaster?: ReturnType<import('../../realtime/directMessages/directMessageBroadcaster.js').createDirectMessageBroadcaster> | null,
 *   directMessageModerationService: ReturnType<import('./directMessageModerationService.js').createDirectMessageModerationService>,
 *   directMessagePermissionService: ReturnType<import('./directMessagePermissionService.js').createDirectMessagePermissionService>,
 *   directMessageRateLimitService: ReturnType<import('./directMessageRateLimitService.js').createDirectMessageRateLimitService>,
 *   directMessageRepository: ReturnType<import('./directMessageRepository.js').createDirectMessageRepository>,
 *   directMessageRetentionService: ReturnType<import('./directMessageRetentionService.js').createDirectMessageRetentionService>,
 *   notificationPublisher?: any,
 *   policy: ReturnType<import('../../models/directMessages/DirectMessageRetentionPolicy.js').createDirectMessageRetentionPolicy>,
 *   sessionPresenceService?: ReturnType<import('../auth/sessionPresenceService.js').createSessionPresenceService> | null,
 *   sendIdempotencyRepository: ReturnType<import('./sendIdempotencyRepository.js').createSendIdempotencyRepository>
 * }} options
 */
export function createDirectMessageService({
  authenticatedSessionModel,
  clock = { now: () => new Date() },
  db,
  directMessageBroadcaster = null,
  directMessageModerationService,
  directMessagePermissionService,
  directMessageRateLimitService,
  directMessageRepository,
  directMessageRetentionService,
  notificationPublisher = null,
  policy,
  sessionPresenceService = null,
  sendIdempotencyRepository
}) {
  function loadOrCreateThread({ friendId, requesterId }) {
    directMessagePermissionService.ensureConfirmedFriendAccess({
      friendId,
      requesterId
    });
    return directMessageRepository.getOrCreateThread({
      createdAt: clock.now().toISOString(),
      participantAId: requesterId,
      participantBId: friendId
    });
  }

  function publishAcceptedMessage({ message, recipientOnline }) {
    const recipientIds = recipientOnline ? [message.senderId, message.recipientId] : [message.senderId];
    directMessageBroadcaster?.publishToUsers({
      eventType: 'dm.message.received',
      payload: {
        message,
        threadId: message.threadId
      },
      threadId: message.threadId,
      userIds: recipientIds
    });

    if (!recipientOnline) {
      directMessageBroadcaster?.publish({
        eventType: 'dm.delivery.pending',
        payload: {
          messageId: message.messageId,
          recipientId: message.recipientId,
          threadId: message.threadId
        },
        threadId: message.threadId,
        userId: message.senderId
      });
    }

    // Publish real-time notification to recipient
    if (recipientOnline) {
      notificationPublisher?.publish({
        userId: message.recipientId,
        eventType: 'notification.direct_message.received',
        payload: {
          messageId: message.messageId,
          senderId: message.senderId,
          threadId: message.threadId,
          content: message.content,
          createdAt: message.createdAt
        }
      });
    }
  }

  function prepareSubmission({
    clientMessageId,
    content,
    friendId,
    requesterId
  }) {
    directMessagePermissionService.ensureConfirmedFriendAccess({
      friendId,
      requesterId
    });
    const normalizedSubmission = directMessageModerationService.normalizeSubmission({
      clientMessageId,
      content
    });
    const existingThread = directMessageRepository.findThreadByParticipants({
      participantAId: requesterId,
      participantBId: friendId
    });
    const moderationResult = directMessageModerationService.evaluateMessage({
      content: normalizedSubmission.content
    });

    if (!moderationResult.allowed) {
      const event = directMessageModerationService.recordBlockedMessage({
        content: normalizedSubmission.content,
        occurredAt: clock.now().toISOString(),
        reasonCode: moderationResult.reasonCode,
        recipientId: friendId,
        senderId: requesterId,
        threadId: existingThread?.threadId ?? null
      });
      throw createDirectMessageError('DIRECT_MESSAGE_MODERATION_BLOCKED', {
        details: {
          moderationEventId: event.eventId
        }
      });
    }

    return normalizedSubmission;
  }

  const storeAcceptedMessageTransaction = db.transaction(({
    clientMessageId,
    content,
    friendId,
    requesterId
  }) => {
    const now = clock.now();
    const nowIso = now.toISOString();
    const thread = loadOrCreateThread({
      friendId,
      requesterId
    });
    const normalizedSubmission = {
      clientMessageId,
      content
    };
    const requestHash = hashSubmission(normalizedSubmission.content);

    sendIdempotencyRepository.deleteExpired({
      asOf: nowIso
    });
    const duplicateRecord = sendIdempotencyRepository.findActiveRecord({
      asOf: nowIso,
      clientMessageId: normalizedSubmission.clientMessageId,
      recipientId: friendId,
      senderId: requesterId
    });
    if (duplicateRecord) {
      throw createDirectMessageError('DUPLICATE_MESSAGE', {
        details: {
          clientMessageId: normalizedSubmission.clientMessageId,
          dedupeWindowSeconds: policy.dedupeWindowSeconds,
          existingMessageId: duplicateRecord.firstAcceptedMessageId,
          threadId: duplicateRecord.threadId
        }
      });
    }

    const rateLimitResult = directMessageRateLimitService.consume({
      senderId: requesterId
    });
    if (!rateLimitResult.allowed) {
      throw createDirectMessageError('RATE_LIMITED', {
        details: {
          limitWindowSeconds: policy.rateLimitWindowSeconds,
          maxAcceptedMessages: policy.rateLimitMaxAccepted
        },
        retryAfterSeconds: rateLimitResult.retryAfterSeconds
      });
    }

    const recipientSession = authenticatedSessionModel.findActiveByAccountId(friendId);
    const recipientOnline = sessionPresenceService
      ? sessionPresenceService.isOnlineSession(recipientSession)
      : Boolean(recipientSession);
    const acceptedMessage = createDirectMessage({
      clientMessageId: normalizedSubmission.clientMessageId,
      content: normalizedSubmission.content,
      createdAt: nowIso,
      deliveryState: recipientOnline
        ? DIRECT_MESSAGE_DELIVERY_STATE.DELIVERED_ONLINE
        : DIRECT_MESSAGE_DELIVERY_STATE.PENDING_OFFLINE_DELIVERY,
      recipientId: friendId,
      senderId: requesterId,
      threadId: thread.threadId
    });
    const retentionExpiresAt = directMessageRetentionService.calculateExpiresAt({
      acceptedAt: acceptedMessage.createdAt
    });

    let persistedMessage;
    try {
      persistedMessage = directMessageRepository.storeAcceptedMessage({
        message: acceptedMessage,
        retentionExpiresAt
      });
    } catch (error) {
      if (error?.code === 'DIRECT_MESSAGE_STORAGE_UNAVAILABLE') {
        throw createDirectMessageError('DIRECT_MESSAGE_STORAGE_UNAVAILABLE');
      }

      throw error;
    }

    sendIdempotencyRepository.saveAcceptedRecord(
      createSendIdempotencyRecord({
        clientMessageId: normalizedSubmission.clientMessageId,
        dedupeWindowEndsAt: new Date(
          now.getTime() + policy.dedupeWindowSeconds * 1000
        ).toISOString(),
        firstAcceptedAt: acceptedMessage.createdAt,
        firstAcceptedMessageId: persistedMessage.messageId,
        recipientId: friendId,
        requestHash,
        senderId: requesterId,
        threadId: thread.threadId
      })
    );
    directMessageRepository.setThreadVisibility({
      isHiddenLocally: false,
      playerId: requesterId,
      threadId: thread.threadId
    });

    return {
      message: persistedMessage,
      recipientOnline
    };
  });

  return {
    getThread({ friendId, requesterId }) {
      const thread = loadOrCreateThread({
        friendId,
        requesterId
      });
      directMessageRepository.setThreadVisibility({
        isHiddenLocally: false,
        playerId: requesterId,
        threadId: thread.threadId
      });
      this.presentPendingMessages({
        recipientId: requesterId,
        threadId: thread.threadId
      });

      try {
        return {
          friendId,
          messages: directMessageRepository.listMessages({
            threadId: thread.threadId
          }),
          threadId: thread.threadId
        };
      } catch (error) {
        if (error?.code === 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE') {
          throw createDirectMessageError('DIRECT_MESSAGE_HISTORY_UNAVAILABLE');
        }

        throw error;
      }
    },
    listInbox({ limit = 10, requesterId }) {
      return directMessageRepository.listIncomingInboxEntries({
        limit,
        recipientId: requesterId
      });
    },
    hideThread({ friendId, requesterId }) {
      const thread = loadOrCreateThread({
        friendId,
        requesterId
      });
      directMessageRepository.setThreadVisibility({
        hiddenAt: clock.now().toISOString(),
        isHiddenLocally: true,
        playerId: requesterId,
        threadId: thread.threadId
      });
      directMessageBroadcaster?.publish({
        eventType: 'dm.thread.hidden',
        payload: {
          hiddenLocally: true,
          threadId: thread.threadId
        },
        threadId: thread.threadId,
        userId: requesterId
      });
      return thread;
    },
    presentPendingMessages({ recipientId, threadId }) {
      return directMessageRepository.markMessagesPresentedAfterReconnect({
        recipientId,
        threadId
      });
    },
    sendMessage({
      clientMessageId,
      content,
      friendId,
      requesterId
    }) {
      const normalizedSubmission = prepareSubmission({
        clientMessageId,
        content,
        friendId,
        requesterId
      });
      const result = storeAcceptedMessageTransaction({
        clientMessageId: normalizedSubmission.clientMessageId,
        content: normalizedSubmission.content,
        friendId,
        requesterId
      });
      publishAcceptedMessage(result);
      return result.message;
    }
  };
}
