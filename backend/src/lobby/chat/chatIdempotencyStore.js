/* Purpose: Persist per-participant clientMessageId replay state and reconnect queues for UC-23. */
import { createHash, randomUUID } from 'node:crypto';
import { CHAT_RETRY_STATUS, CHAT_SUBMISSION_STATUS, cloneChatValue } from './chatTypes.js';

function createKey(lobbyId, playerId, clientMessageId) {
  return `${lobbyId}::${playerId}::${clientMessageId}`;
}

function hashContent(content) {
  return createHash('sha256').update(content).digest('hex');
}

/**
 * Create the chat idempotency store.
 */
export function createChatIdempotencyStore() {
  const recordsByKey = new Map();

  return {
    clearLobby(lobbyId) {
      for (const key of recordsByKey.keys()) {
        if (key.startsWith(`${lobbyId}::`)) {
          recordsByKey.delete(key);
        }
      }
    },
    getRecord({ clientMessageId, lobbyId, playerId }) {
      return cloneChatValue(recordsByKey.get(createKey(lobbyId, playerId, clientMessageId)) ?? null);
    },
    listQueuedRetries({ lobbyId, playerId }) {
      return [...recordsByKey.values()]
        .filter(
          (record) =>
            record.lobbyId === lobbyId &&
            record.playerId === playerId &&
            record.queuedRetry?.retryStatus === CHAT_RETRY_STATUS.PENDING
        )
        .map(cloneChatValue);
    },
    listRecords() {
      return [...recordsByKey.values()].map(cloneChatValue);
    },
    markRetryExpired({ clientMessageId, lobbyId, playerId }) {
      const key = createKey(lobbyId, playerId, clientMessageId);
      const currentRecord = recordsByKey.get(key);
      if (!currentRecord?.queuedRetry) {
        return null;
      }

      const nextRecord = {
        ...currentRecord,
        queuedRetry: {
          ...currentRecord.queuedRetry,
          retryStatus: CHAT_RETRY_STATUS.EXPIRED
        }
      };
      recordsByKey.set(key, nextRecord);
      return cloneChatValue(nextRecord);
    },
    markRetryFailed({ clientMessageId, failureReason, lobbyId, playerId }) {
      const key = createKey(lobbyId, playerId, clientMessageId);
      const currentRecord = recordsByKey.get(key);
      if (!currentRecord?.queuedRetry) {
        return null;
      }

      const nextRecord = {
        ...currentRecord,
        queuedRetry: {
          ...currentRecord.queuedRetry,
          failureReason,
          retryStatus: CHAT_RETRY_STATUS.FAILED
        }
      };
      recordsByKey.set(key, nextRecord);
      return cloneChatValue(nextRecord);
    },
    markRetrySent({ clientMessageId, lobbyId, messageId, playerId }) {
      const key = createKey(lobbyId, playerId, clientMessageId);
      const currentRecord = recordsByKey.get(key);
      if (!currentRecord?.queuedRetry) {
        return null;
      }

      const nextRecord = {
        ...currentRecord,
        queuedRetry: {
          ...currentRecord.queuedRetry,
          retryStatus: CHAT_RETRY_STATUS.SENT
        },
        resultMessageId: messageId,
        status: CHAT_SUBMISSION_STATUS.ACCEPTED
      };
      recordsByKey.set(key, nextRecord);
      return cloneChatValue(nextRecord);
    },
    queueRetry({ clientMessageId, content, lobbyId, playerId, queuedAt }) {
      const record = {
        attemptId: randomUUID(),
        clientMessageId,
        content,
        contentHash: hashContent(content),
        lobbyId,
        playerId,
        queuedRetry: {
          failureReason: null,
          queuedAt,
          queuedRetryId: randomUUID(),
          retryStatus: CHAT_RETRY_STATUS.PENDING
        },
        resultMessageId: null,
        status: CHAT_SUBMISSION_STATUS.QUEUED_FOR_RECONNECT,
        submittedAt: queuedAt
      };
      recordsByKey.set(createKey(lobbyId, playerId, clientMessageId), record);
      return cloneChatValue(record);
    },
    recordAccepted({ clientMessageId, content, lobbyId, messageId, playerId, submittedAt }) {
      const record = {
        attemptId: randomUUID(),
        clientMessageId,
        contentHash: hashContent(content),
        lobbyId,
        playerId,
        queuedRetry: null,
        resultMessageId: messageId,
        status: CHAT_SUBMISSION_STATUS.ACCEPTED,
        submittedAt
      };
      recordsByKey.set(createKey(lobbyId, playerId, clientMessageId), record);
      return cloneChatValue(record);
    }
  };
}
