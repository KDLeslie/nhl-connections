/* Purpose: Provide deterministic lobby-chat realtime publishing and socket-like handlers for UC-23. */
import { toChatErrorResponse } from '../../api/errors/chatErrorResponse.js';

function cloneEvent(event) {
  return structuredClone(event);
}

/**
 * Create the in-memory lobby-chat realtime publisher.
 */
export function createLobbyChatRealtimePublisher() {
  const listenersByLobbyId = new Map();
  const publishedEventsByLobbyId = new Map();

  return {
    listPublishedEvents(lobbyId) {
      return (publishedEventsByLobbyId.get(lobbyId) ?? []).map(cloneEvent);
    },
    publish({ eventType, lobbyId, payload }) {
      const event = cloneEvent({
        eventType,
        payload
      });
      const publishedEvents = publishedEventsByLobbyId.get(lobbyId) ?? [];
      publishedEvents.push(event);
      publishedEventsByLobbyId.set(lobbyId, publishedEvents);

      for (const listener of listenersByLobbyId.get(lobbyId) ?? []) {
        listener(cloneEvent(event));
      }

      return cloneEvent(event);
    },
    subscribe(lobbyId, listener) {
      const listeners = listenersByLobbyId.get(lobbyId) ?? new Set();
      listeners.add(listener);
      listenersByLobbyId.set(lobbyId, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByLobbyId.delete(lobbyId);
        }
      };
    }
  };
}

/**
 * Create the socket-like lobby-chat handler used by tests and future realtime transport wiring.
 * @param {{
 *   chatSendService: ReturnType<import('../../lobby/chat/chatSendService.js').createChatSendService>,
 *   lobbyChatRealtimePublisher: ReturnType<typeof createLobbyChatRealtimePublisher>
 * }} options
 */
export function createLobbyChatSocket({
  chatSendService,
  lobbyChatRealtimePublisher
}) {
  function publishError({ error, lobbyId, requestType }) {
    const { body } = toChatErrorResponse(error);
    return lobbyChatRealtimePublisher.publish({
      eventType: 'lobby.chat.error',
      lobbyId,
      payload: {
        error: body,
        lobbyId,
        requestType
      }
    });
  }

  return {
    flushQueuedRetries({ lobbyId, participant }) {
      return chatSendService.flushQueuedRetries({
        lobbyId,
        participant
      });
    },
    handleRequestHistory({ lobbyId, participant }) {
      try {
        const history = chatSendService.getHistory({
          lobbyId,
          participant
        });
        lobbyChatRealtimePublisher.publish({
          eventType: 'lobby.chat.history',
          lobbyId,
          payload: history
        });
        return history;
      } catch (error) {
        publishError({
          error,
          lobbyId,
          requestType: 'history'
        });
        throw error;
      }
    },
    handleSend({
      clientMessageId,
      connectionState = 'connected',
      content,
      lobbyId,
      participant
    }) {
      if (connectionState === 'disconnected') {
        return chatSendService.queueReconnectMessage({
          clientMessageId,
          content,
          lobbyId,
          participant
        });
      }

      try {
        const result = chatSendService.sendMessage({
          clientMessageId,
          content,
          lobbyId,
          participant
        });
        if (result.kind === 'duplicate') {
          lobbyChatRealtimePublisher.publish({
            eventType: 'lobby.chat.duplicate_suppressed',
            lobbyId,
            payload: {
              clientMessageId,
              existingMessageId: result.existingMessage?.messageId,
              lobbyId
            }
          });
        }
        return result;
      } catch (error) {
        publishError({
          error,
          lobbyId,
          requestType: 'send'
        });
        throw error;
      }
    }
  };
}
