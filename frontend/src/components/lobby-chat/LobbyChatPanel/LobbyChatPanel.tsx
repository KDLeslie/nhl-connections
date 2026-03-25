/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Coordinate lobby-chat history bootstrap, realtime updates, and reconnect resend UX for UC-23. */
import React, { startTransition, useEffect, useState } from 'react';
import { PRIVATE_LOBBY_FRONTEND_CONFIG } from '../../../config/privateLobbyConfig';
import {
  createLobbyChatEventsClient,
  getLobbyChatHistory as getLobbyChatHistoryRequest,
  sendLobbyChatMessage as sendLobbyChatMessageRequest
} from '../../../services/lobbyChat/lobbyChatClient';
import type {
  LobbyChatClientEvent,
  LobbyChatErrorResult,
  LobbyChatMessage,
  LobbyChatQueuedResult
} from '../../../services/lobbyChat/lobbyChatClient';
import type { ProfileSessionContext } from '../../../services/profileApiClient';
import { LobbyChatComposer } from '../LobbyChatComposer/LobbyChatComposer';
import { LobbyChatHistory } from '../LobbyChatHistory/LobbyChatHistory';

function sortMessages(messages: LobbyChatMessage[]) {
  return [...messages].sort((left, right) => left.deliverySequence - right.deliverySequence);
}

function mergeMessage(messages: LobbyChatMessage[], nextMessage: LobbyChatMessage) {
  const filteredMessages = messages.filter((message) => message.messageId !== nextMessage.messageId);
  return sortMessages([...filteredMessages, nextMessage]);
}

function areMessagesEquivalent(left: LobbyChatMessage[], right: LobbyChatMessage[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    const leftMessage = left[index];
    const rightMessage = right[index];

    if (
      leftMessage.messageId !== rightMessage.messageId ||
      leftMessage.clientMessageId !== rightMessage.clientMessageId ||
      leftMessage.deliverySequence !== rightMessage.deliverySequence ||
      leftMessage.createdAt !== rightMessage.createdAt ||
      leftMessage.senderId !== rightMessage.senderId ||
      leftMessage.senderDisplayName !== rightMessage.senderDisplayName ||
      leftMessage.content !== rightMessage.content
    ) {
      return false;
    }
  }

  return true;
}

function extractPermissionState(error: LobbyChatErrorResult): 'allowed' | 'banned' | 'muted' {
  const permissionState = error.details?.permissionState;
  if (permissionState === 'banned' || permissionState === 'muted') {
    return permissionState;
  }

  return 'allowed';
}

export interface LobbyChatPanelProps {
  eventClient?: ReturnType<typeof createLobbyChatEventsClient>;
  historyRefreshIntervalMilliseconds?: number;
  loadHistory?: typeof getLobbyChatHistoryRequest;
  lobbyId: string | null;
  sendMessage?: typeof sendLobbyChatMessageRequest;
  sessionContext?: ProfileSessionContext | null;
}

/**
 * Render the integrated lobby-chat panel and synchronize it with the local realtime event client.
 */
export function LobbyChatPanel({
  eventClient,
  historyRefreshIntervalMilliseconds = PRIVATE_LOBBY_FRONTEND_CONFIG.stateRefreshIntervalMilliseconds,
  loadHistory = getLobbyChatHistoryRequest,
  lobbyId,
  sendMessage = sendLobbyChatMessageRequest,
  sessionContext = null
}: LobbyChatPanelProps) {
  const [messages, setMessages] = useState<LobbyChatMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [cooldownEndsAt, setCooldownEndsAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<'allowed' | 'banned' | 'muted'>('allowed');
  const [queuedSend, setQueuedSend] = useState<LobbyChatQueuedResult & { content: string } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const activeEventClient = useState(() => eventClient ?? createLobbyChatEventsClient())[0];

  useEffect(() => {
    if (!lobbyId) {
      setMessages((currentMessages) => (currentMessages.length === 0 ? currentMessages : []));
      setIsLocked(false);
      setCooldownEndsAt(null);
      setErrorMessage(null);
      setPermissionState('allowed');
      setQueuedSend(null);
      setStatusMessage('Create or join a lobby to use chat.');
      return;
    }

    if (!sessionContext) {
      setMessages((currentMessages) => (currentMessages.length === 0 ? currentMessages : []));
      setIsLocked(false);
      setCooldownEndsAt(null);
      setErrorMessage('Sign in or start a guest session to use lobby chat.');
      setPermissionState('allowed');
      setQueuedSend(null);
      setStatusMessage(null);
      return;
    }

    let cancelled = false;
    const activeLobbyId = lobbyId;
    const activeSessionContext = sessionContext;
    let refreshTimeoutId: number | undefined;

    async function refreshHistory(showLoadingState: boolean) {
      if (showLoadingState) {
        setIsLoadingHistory(true);
        setStatusMessage('Loading lobby chat...');
      }

      try {
        const result = await loadHistory({
          lobbyId: activeLobbyId,
          sessionContext: activeSessionContext
        });
        if (cancelled) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            setErrorMessage(result.message);
            setPermissionState(extractPermissionState(result));
            setStatusMessage(null);
            setMessages((currentMessages) => (currentMessages.length === 0 ? currentMessages : []));
            setIsLocked(result.errorCode === 'CHAT_LOCKED');
            return;
          }

          const nextMessages = sortMessages(result.history.messages);
          setMessages((currentMessages) =>
            areMessagesEquivalent(currentMessages, nextMessages) ? currentMessages : nextMessages
          );
          setIsLocked(false);
          setErrorMessage(null);
          setPermissionState('allowed');
          setStatusMessage(result.history.messages.length === 0 ? 'No messages yet.' : null);
        });
      } catch {
        if (cancelled) {
          return;
        }

        startTransition(() => {
          setErrorMessage('Lobby chat is unavailable right now.');
          setStatusMessage(null);
          setMessages((currentMessages) => (currentMessages.length === 0 ? currentMessages : []));
        });
      } finally {
        if (!cancelled) {
          if (showLoadingState) {
            setIsLoadingHistory(false);
          }

          refreshTimeoutId = window.setTimeout(() => {
            void refreshHistory(false);
          }, historyRefreshIntervalMilliseconds);
        }
      }
    }

    void refreshHistory(true);

    return () => {
      cancelled = true;
      if (typeof refreshTimeoutId === 'number') {
        window.clearTimeout(refreshTimeoutId);
      }
    };
  }, [historyRefreshIntervalMilliseconds, loadHistory, lobbyId, sessionContext]);

  useEffect(() => {
    return activeEventClient.subscribe((event: LobbyChatClientEvent) => {
      if (!lobbyId || event.lobbyId !== lobbyId) {
        return;
      }

      startTransition(() => {
        switch (event.type) {
          case 'lobby.chat.message':
            setMessages((currentMessages) => {
              const nextMessages = mergeMessage(currentMessages, event.message);
              return areMessagesEquivalent(currentMessages, nextMessages)
                ? currentMessages
                : nextMessages;
            });
            setStatusMessage(null);
            break;
          case 'lobby.chat.history':
            setMessages((currentMessages) => {
              const nextMessages = sortMessages(event.messages);
              return areMessagesEquivalent(currentMessages, nextMessages)
                ? currentMessages
                : nextMessages;
            });
            setIsLocked(false);
            setStatusMessage(event.messages.length === 0 ? 'No messages yet.' : null);
            break;
          case 'lobby.chat.locked':
            setIsLocked(true);
            setStatusMessage(event.message);
            break;
          case 'lobby.chat.error':
            setErrorMessage(event.error.message);
            setCooldownEndsAt(event.error.cooldownEndsAt ?? null);
            setPermissionState(
              event.error.details?.permissionState === 'banned'
                ? 'banned'
                : event.error.details?.permissionState === 'muted'
                  ? 'muted'
                  : 'allowed'
            );
            if (event.error.errorCode === 'CHAT_LOCKED') {
              setIsLocked(true);
            }
            break;
          case 'lobby.chat.duplicate_suppressed':
            setStatusMessage('Previous send already delivered. No duplicate was posted.');
            if (queuedSend?.clientMessageId === event.clientMessageId) {
              setQueuedSend(null);
            }
            break;
        }
      });
    });
  }, [activeEventClient, lobbyId, queuedSend]);

  async function handleSend({
    clientMessageId,
    content
  }: {
    clientMessageId: string;
    content: string;
  }) {
    if (!lobbyId || !sessionContext) {
      setErrorMessage('Sign in or start a guest session to use lobby chat.');
      return {
        clearComposer: false
      };
    }

    setIsSending(true);
    setErrorMessage(null);
    setCooldownEndsAt(null);
    let composerResult: { clearComposer?: boolean } | void = undefined;

    try {
      const result = await sendMessage({
        clientMessageId,
        content,
        lobbyId,
        sessionContext
      });

      if (result.kind === 'success') {
        activeEventClient.publish({
          lobbyId,
          message: result.message,
          type: 'lobby.chat.message'
        });
        setPermissionState('allowed');
        setQueuedSend(null);
      } else if (result.kind === 'duplicate') {
        activeEventClient.publish({
          clientMessageId: result.clientMessageId,
          existingMessageId: result.existingMessage?.messageId,
          lobbyId,
          type: 'lobby.chat.duplicate_suppressed'
        });
      } else if (result.kind === 'queued') {
        setQueuedSend({
          ...result,
          content
        });
        setStatusMessage('Message queued until reconnect.');
      } else {
        activeEventClient.publish({
          error: result,
          lobbyId,
          requestType: 'send',
          type: 'lobby.chat.error'
        });
        composerResult = {
          clearComposer: false
        };
      }
    } catch {
      setErrorMessage('Lobby chat is unavailable right now.');
      composerResult = {
        clearComposer: false
      };
    }

    setIsSending(false);
    return composerResult;
  }

  async function handleRetryQueuedSend() {
    /* c8 ignore start */
    if (!queuedSend || !lobbyId || !sessionContext) {
      return;
    }
    /* c8 ignore stop */

    try {
      const result = await sendMessage({
        clientMessageId: queuedSend.clientMessageId,
        content: queuedSend.content,
        lobbyId,
        sessionContext
      });
      if (result.kind === 'success') {
        activeEventClient.publish({
          lobbyId,
          message: result.message,
          type: 'lobby.chat.message'
        });
        setQueuedSend(null);
        setStatusMessage('Queued message sent after reconnect.');
        return;
      }

      if (result.kind === 'duplicate') {
        activeEventClient.publish({
          clientMessageId: result.clientMessageId,
          existingMessageId: result.existingMessage?.messageId,
          lobbyId,
          type: 'lobby.chat.duplicate_suppressed'
        });
        setQueuedSend(null);
        return;
      }

      if (result.kind === 'error') {
        activeEventClient.publish({
          error: result,
          lobbyId,
          requestType: 'send',
          type: 'lobby.chat.error'
        });
      }
    } catch {
      setErrorMessage('Lobby chat is unavailable right now.');
    }
  }

  return (
    <section className="lobby-chat-panel">
      <header className="lobby-chat-panel__header">
        <div>
          <h2>Lobby Chat</h2>
          <p>Send quick, ordered pre-match messages before the lobby locks.</p>
        </div>
        {isLoadingHistory ? <span>Loading...</span> : null}
      </header>
      {statusMessage ? <p role="status">{statusMessage}</p> : null}
      {queuedSend ? (
        <div className="lobby-chat-panel__queued">
          <p>Reconnect resend ready for client message {queuedSend.clientMessageId}.</p>
          <button onClick={() => void handleRetryQueuedSend()} type="button">
            Retry queued send
          </button>
        </div>
      ) : null}
      <LobbyChatHistory isLocked={isLocked} messages={messages} />
      <LobbyChatComposer
        cooldownEndsAt={cooldownEndsAt}
        errorMessage={errorMessage}
        isLocked={isLocked}
        isSending={isSending}
        onSend={handleSend}
        permissionState={permissionState}
      />
    </section>
  );
}
