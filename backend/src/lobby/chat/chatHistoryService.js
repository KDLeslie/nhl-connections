/* Purpose: Manage ordered lobby-chat retention, lookup, and stream status for UC-23. */
import { randomUUID } from 'node:crypto';
import { CHAT_STREAM_STATUS, cloneChatValue } from './chatTypes.js';

function createDefaultStream() {
  return {
    lastSequence: 0,
    lastUpdatedAt: null,
    messages: [],
    status: CHAT_STREAM_STATUS.ACTIVE
  };
}

/**
 * Create the chat history service.
 * @param {{
 *   clock?: { now: () => Date },
 *   historyLimit?: number,
 *   testControls?: {
 *     chatHistoryFailuresRemaining?: number
 *   }
 * }} options
 */
export function createChatHistoryService({
  clock = { now: () => new Date() },
  historyLimit = 50,
  testControls = {}
} = {}) {
  const streamsByLobbyId = new Map();

  function getOrCreateStream(lobbyId) {
    const existingStream = streamsByLobbyId.get(lobbyId);
    if (existingStream) {
      return existingStream;
    }

    const stream = createDefaultStream();
    streamsByLobbyId.set(lobbyId, stream);
    return stream;
  }

  return {
    activateLobby({ activatedAt = clock.now().toISOString(), lobbyId }) {
      const currentStream = getOrCreateStream(lobbyId);
      if (currentStream.status === CHAT_STREAM_STATUS.ENDED) {
        return cloneChatValue(currentStream);
      }

      const nextStream = {
        ...currentStream,
        lastUpdatedAt: activatedAt,
        status: CHAT_STREAM_STATUS.ACTIVE
      };
      streamsByLobbyId.set(lobbyId, nextStream);
      return cloneChatValue(nextStream);
    },
    appendMessage({
      clientMessageId,
      content,
      createdAt = clock.now().toISOString(),
      lobbyId,
      messageId = `chat-${randomUUID()}`,
      senderDisplayName,
      senderId
    }) {
      const stream = getOrCreateStream(lobbyId);
      const message = {
        clientMessageId,
        content,
        createdAt,
        deliverySequence: stream.lastSequence + 1,
        lobbyId,
        messageId,
        senderDisplayName,
        senderId
      };
      const nextStream = {
        ...stream,
        lastSequence: message.deliverySequence,
        lastUpdatedAt: createdAt,
        messages: [...stream.messages, message].slice(-historyLimit)
      };
      streamsByLobbyId.set(lobbyId, nextStream);
      return cloneChatValue(message);
    },
    clearLobby({ endedAt = clock.now().toISOString(), lobbyId }) {
      const currentStream = getOrCreateStream(lobbyId);
      const nextStream = {
        ...currentStream,
        lastSequence: 0,
        lastUpdatedAt: endedAt,
        messages: [],
        status: CHAT_STREAM_STATUS.ENDED
      };
      streamsByLobbyId.set(lobbyId, nextStream);
      return cloneChatValue(nextStream);
    },
    getHistory({ lobbyId }) {
      if (Number(testControls.chatHistoryFailuresRemaining ?? 0) > 0) {
        testControls.chatHistoryFailuresRemaining -= 1;
        const error = new Error('Recent lobby chat is unavailable right now.');
        error.code = 'CHAT_HISTORY_UNAVAILABLE';
        throw error;
      }

      const stream = getOrCreateStream(lobbyId);
      return {
        historyLimit,
        lobbyId,
        messages: stream.messages.map(cloneChatValue)
      };
    },
    getMessageById({ lobbyId, messageId }) {
      return (
        getOrCreateStream(lobbyId).messages.find((message) => message.messageId === messageId) ?? null
      );
    },
    getStream(lobbyId) {
      return cloneChatValue(getOrCreateStream(lobbyId));
    },
    lockLobby({ lobbyId, lockedAt = clock.now().toISOString() }) {
      const currentStream = getOrCreateStream(lobbyId);
      if (currentStream.status === CHAT_STREAM_STATUS.ENDED) {
        return cloneChatValue(currentStream);
      }

      const nextStream = {
        ...currentStream,
        lastUpdatedAt: lockedAt,
        status: CHAT_STREAM_STATUS.LOCKED
      };
      streamsByLobbyId.set(lobbyId, nextStream);
      return cloneChatValue(nextStream);
    }
  };
}
