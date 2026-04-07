/* Purpose: Persist UC-24 direct-message threads, messages, visibility, and retention state in SQLite. */
import { createDirectMessage } from '../../models/directMessages/DirectMessage.js';
import { createDirectMessageThread } from '../../models/directMessages/DirectMessageThread.js';
import { createMessageRateLimitState } from '../../models/directMessages/MessageRateLimitState.js';

function hydrateThread(row) {
  return row ?? null;
}

function hydrateMessage(row) {
  return row
    ? createDirectMessage({
        clientMessageId: row.clientMessageId,
        content: row.content,
        createdAt: row.createdAt,
        deliveryState: row.deliveryState,
        messageId: row.messageId,
        moderationState: row.moderationState,
        recipientId: row.recipientId,
        senderId: row.senderId,
        threadId: row.threadId
      })
    : null;
}

function hydrateInboxEntry(row) {
  if (!row) {
    return null;
  }

  return {
    friendUserId: row.friendUserId,
    message: hydrateMessage(row)
  };
}

function hydrateVisibility(row) {
  if (!row) {
    return null;
  }

  return {
    hiddenAt: row.hiddenAt,
    isHiddenLocally: Boolean(row.isHiddenLocally),
    playerId: row.playerId,
    threadId: row.threadId
  };
}

function hydrateRateLimitState(row) {
  return row
    ? createMessageRateLimitState({
        acceptedMessageCount: row.acceptedMessageCount,
        blockedUntil: row.blockedUntil,
        senderId: row.senderId,
        windowEndsAt: row.windowEndsAt,
        windowStartedAt: row.windowStartedAt
      })
    : null;
}

/**
 * Create the direct-message repository.
 * @param {{
 *   db: import('better-sqlite3').Database,
 *   testControls?: {
 *     directMessageHistoryFailuresRemaining?: number,
 *     directMessageStorageFailuresRemaining?: number
 *   }
 * }} options
 */
export function createDirectMessageRepository({
  db,
  testControls = {}
}) {
  const createThreadStatement = db.prepare(`
    INSERT OR IGNORE INTO direct_message_threads (
      thread_id,
      participant_a_id,
      participant_b_id,
      created_at,
      last_accepted_message_at,
      retention_expires_at,
      thread_status
    ) VALUES (
      @threadId,
      @participantAId,
      @participantBId,
      @createdAt,
      @lastAcceptedMessageAt,
      @retentionExpiresAt,
      @threadStatus
    )
  `);
  const findThreadByIdStatement = db.prepare(`
    SELECT
      thread_id AS threadId,
      participant_a_id AS participantAId,
      participant_b_id AS participantBId,
      created_at AS createdAt,
      last_accepted_message_at AS lastAcceptedMessageAt,
      retention_expires_at AS retentionExpiresAt,
      thread_status AS threadStatus
    FROM direct_message_threads
    WHERE thread_id = ?
  `);
  const findThreadByParticipantsStatement = db.prepare(`
    SELECT
      thread_id AS threadId,
      participant_a_id AS participantAId,
      participant_b_id AS participantBId,
      created_at AS createdAt,
      last_accepted_message_at AS lastAcceptedMessageAt,
      retention_expires_at AS retentionExpiresAt,
      thread_status AS threadStatus
    FROM direct_message_threads
    WHERE participant_a_id = @participantAId AND participant_b_id = @participantBId
  `);
  const listMessagesStatement = db.prepare(`
    SELECT
      message_id AS messageId,
      thread_id AS threadId,
      sender_id AS senderId,
      recipient_id AS recipientId,
      client_message_id AS clientMessageId,
      content,
      created_at AS createdAt,
      delivery_state AS deliveryState,
      moderation_state AS moderationState
    FROM direct_message_messages
    WHERE thread_id = ?
    ORDER BY message_sequence ASC
  `);
  const findMessageByIdStatement = db.prepare(`
    SELECT
      message_id AS messageId,
      thread_id AS threadId,
      sender_id AS senderId,
      recipient_id AS recipientId,
      client_message_id AS clientMessageId,
      content,
      created_at AS createdAt,
      delivery_state AS deliveryState,
      moderation_state AS moderationState
    FROM direct_message_messages
    WHERE message_id = ?
  `);
  const insertMessageStatement = db.prepare(`
    INSERT INTO direct_message_messages (
      message_id,
      thread_id,
      sender_id,
      recipient_id,
      client_message_id,
      content,
      created_at,
      delivery_state,
      moderation_state
    ) VALUES (
      @messageId,
      @threadId,
      @senderId,
      @recipientId,
      @clientMessageId,
      @content,
      @createdAt,
      @deliveryState,
      @moderationState
    )
  `);
  const updateThreadAfterAcceptedMessageStatement = db.prepare(`
    UPDATE direct_message_threads
    SET
      last_accepted_message_at = @lastAcceptedMessageAt,
      retention_expires_at = @retentionExpiresAt,
      thread_status = 'active'
    WHERE thread_id = @threadId
  `);
  const upsertVisibilityStatement = db.prepare(`
    INSERT INTO direct_message_thread_visibility (
      thread_id,
      player_id,
      is_hidden_locally,
      hidden_at
    ) VALUES (
      @threadId,
      @playerId,
      @isHiddenLocally,
      @hiddenAt
    )
    ON CONFLICT (thread_id, player_id) DO UPDATE SET
      is_hidden_locally = excluded.is_hidden_locally,
      hidden_at = excluded.hidden_at
  `);
  const findVisibilityStatement = db.prepare(`
    SELECT
      thread_id AS threadId,
      player_id AS playerId,
      is_hidden_locally AS isHiddenLocally,
      hidden_at AS hiddenAt
    FROM direct_message_thread_visibility
    WHERE thread_id = ? AND player_id = ?
  `);
  const listPendingMessagesStatement = db.prepare(`
    SELECT
      message_id AS messageId,
      thread_id AS threadId,
      sender_id AS senderId,
      recipient_id AS recipientId,
      client_message_id AS clientMessageId,
      content,
      created_at AS createdAt,
      delivery_state AS deliveryState,
      moderation_state AS moderationState
    FROM direct_message_messages
    WHERE thread_id = @threadId
      AND recipient_id = @recipientId
      AND delivery_state = 'pending_offline_delivery'
    ORDER BY message_sequence ASC
  `);
  const listIncomingInboxEntriesStatement = db.prepare(`
    SELECT
      message.message_id AS messageId,
      message.thread_id AS threadId,
      message.sender_id AS senderId,
      message.recipient_id AS recipientId,
      message.client_message_id AS clientMessageId,
      message.content,
      message.created_at AS createdAt,
      message.delivery_state AS deliveryState,
      message.moderation_state AS moderationState,
      CASE
        WHEN thread.participant_a_id = @recipientId THEN thread.participant_b_id
        ELSE thread.participant_a_id
      END AS friendUserId
    FROM direct_message_messages AS message
    INNER JOIN direct_message_threads AS thread
      ON thread.thread_id = message.thread_id
    LEFT JOIN direct_message_thread_visibility AS visibility
      ON visibility.thread_id = message.thread_id
      AND visibility.player_id = @recipientId
    WHERE message.recipient_id = @recipientId
      AND COALESCE(visibility.is_hidden_locally, 0) = 0
      AND message.delivery_state = 'pending_offline_delivery'
      AND message.message_sequence = (
        SELECT MAX(latest_message.message_sequence)
        FROM direct_message_messages AS latest_message
        WHERE latest_message.thread_id = message.thread_id
          AND latest_message.recipient_id = @recipientId
      )
    ORDER BY message.created_at DESC, message.message_sequence DESC
    LIMIT @limit
  `);
  const markPresentedAfterReconnectStatement = db.prepare(`
    UPDATE direct_message_messages
    SET delivery_state = 'presented_after_reconnect'
    WHERE thread_id = @threadId
      AND recipient_id = @recipientId
      AND delivery_state = 'pending_offline_delivery'
  `);
  const findRateLimitStateStatement = db.prepare(`
    SELECT
      sender_id AS senderId,
      window_started_at AS windowStartedAt,
      window_ends_at AS windowEndsAt,
      accepted_message_count AS acceptedMessageCount,
      blocked_until AS blockedUntil
    FROM direct_message_rate_limit_state
    WHERE sender_id = ?
  `);
  const upsertRateLimitStateStatement = db.prepare(`
    INSERT INTO direct_message_rate_limit_state (
      sender_id,
      window_started_at,
      window_ends_at,
      accepted_message_count,
      blocked_until
    ) VALUES (
      @senderId,
      @windowStartedAt,
      @windowEndsAt,
      @acceptedMessageCount,
      @blockedUntil
    )
    ON CONFLICT (sender_id) DO UPDATE SET
      window_started_at = excluded.window_started_at,
      window_ends_at = excluded.window_ends_at,
      accepted_message_count = excluded.accepted_message_count,
      blocked_until = excluded.blocked_until
  `);
  const deleteExpiredThreadsStatement = db.prepare(`
    DELETE FROM direct_message_threads
    WHERE retention_expires_at IS NOT NULL
      AND retention_expires_at < @cutoffIso
  `);
  const listExpiredThreadIdsStatement = db.prepare(`
    SELECT thread_id AS threadId
    FROM direct_message_threads
    WHERE retention_expires_at IS NOT NULL
      AND retention_expires_at < @cutoffIso
    ORDER BY retention_expires_at ASC, thread_id ASC
  `);
  const deleteThreadStatement = db.prepare(`
    DELETE FROM direct_message_threads
    WHERE thread_id = ?
  `);

  function maybeFailHistoryLoad() {
    if (Number(testControls.directMessageHistoryFailuresRemaining ?? 0) <= 0) {
      return;
    }

    testControls.directMessageHistoryFailuresRemaining -= 1;
    const error = new Error('Chat history unavailable.');
    error.code = 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE';
    throw error;
  }

  function maybeFailStorage() {
    if (Number(testControls.directMessageStorageFailuresRemaining ?? 0) <= 0) {
      return;
    }

    testControls.directMessageStorageFailuresRemaining -= 1;
    const error = new Error('Message not sent.');
    error.code = 'DIRECT_MESSAGE_STORAGE_UNAVAILABLE';
    throw error;
  }

  return {
    findMessageById(messageId) {
      return hydrateMessage(findMessageByIdStatement.get(messageId));
    },
    findThreadById(threadId) {
      return hydrateThread(findThreadByIdStatement.get(threadId));
    },
    findThreadByParticipants({ participantAId, participantBId }) {
      const normalizedThread = createDirectMessageThread({
        participantAId,
        participantBId
      });
      return hydrateThread(findThreadByParticipantsStatement.get({
        participantAId: normalizedThread.participantAId,
        participantBId: normalizedThread.participantBId
      }));
    },
    getOrCreateThread({
      createdAt,
      participantAId,
      participantBId
    }) {
      const existingThread = this.findThreadByParticipants({
        participantAId,
        participantBId
      });
      if (existingThread) {
        return existingThread;
      }

      const thread = createDirectMessageThread({
        createdAt,
        participantAId,
        participantBId
      });
      createThreadStatement.run(thread);
      return this.findThreadById(thread.threadId);
    },
    getRateLimitState(senderId) {
      return hydrateRateLimitState(findRateLimitStateStatement.get(senderId));
    },
    getThreadVisibility({ playerId, threadId }) {
      return hydrateVisibility(findVisibilityStatement.get(threadId, playerId));
    },
    listMessages({ threadId }) {
      maybeFailHistoryLoad();
      return listMessagesStatement.all(threadId).map(hydrateMessage);
    },
    listIncomingInboxEntries({ limit = 10, recipientId }) {
      return listIncomingInboxEntriesStatement.all({
        limit,
        recipientId
      }).map(hydrateInboxEntry);
    },
    listPendingMessages({ recipientId, threadId }) {
      return listPendingMessagesStatement.all({
        recipientId,
        threadId
      }).map(hydrateMessage);
    },
    markMessagesPresentedAfterReconnect({ recipientId, threadId }) {
      const pendingMessages = this.listPendingMessages({
        recipientId,
        threadId
      });
      if (pendingMessages.length === 0) {
        return [];
      }

      markPresentedAfterReconnectStatement.run({
        recipientId,
        threadId
      });
      return pendingMessages.map((message) => ({
        ...message,
        deliveryState: 'presented_after_reconnect'
      }));
    },
    purgeExpiredThreads({ cutoffIso }) {
      const expiredThreadIds = listExpiredThreadIdsStatement
        .all({
          cutoffIso
        })
        .map((row) => row.threadId);
      deleteExpiredThreadsStatement.run({
        cutoffIso
      });
      return expiredThreadIds;
    },
    removeThreadHistory({ threadId }) {
      return deleteThreadStatement.run(threadId).changes > 0;
    },
    saveRateLimitState(state) {
      const normalizedState = createMessageRateLimitState(state);
      upsertRateLimitStateStatement.run(normalizedState);
      return this.getRateLimitState(normalizedState.senderId);
    },
    setThreadVisibility({
      hiddenAt = null,
      isHiddenLocally,
      playerId,
      threadId
    }) {
      upsertVisibilityStatement.run({
        hiddenAt,
        isHiddenLocally: isHiddenLocally ? 1 : 0,
        playerId,
        threadId
      });
      return this.getThreadVisibility({
        playerId,
        threadId
      });
    },
    storeAcceptedMessage({
      message,
      retentionExpiresAt
    }) {
      maybeFailStorage();
      insertMessageStatement.run(message);
      updateThreadAfterAcceptedMessageStatement.run({
        lastAcceptedMessageAt: message.createdAt,
        retentionExpiresAt,
        threadId: message.threadId
      });
      return this.findMessageById(message.messageId);
    }
  };
}
