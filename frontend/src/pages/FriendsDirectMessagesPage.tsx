/* Purpose: Coordinate UC-24 friend selection, thread loading, local hide, and realtime DM updates for registered sessions. */
import React, { startTransition, useCallback, useEffect, useState } from 'react';
import { getFriendsSummary as getFriendsSummaryRequest } from '../services/friendsClient';
import {
  getDirectMessageThread as getDirectMessageThreadRequest,
  hideDirectMessageThread as hideDirectMessageThreadRequest,
  sendDirectMessage as sendDirectMessageRequest
} from '../services/directMessages/directMessageClient';
import type {
  DirectMessage,
  DirectMessageThreadPayload
} from '../services/directMessages/directMessageClient';
import {
  createDirectMessageRealtimeClient
} from '../services/directMessages/directMessageRealtimeClient';
import type { DirectMessageRealtimeEvent } from '../services/directMessages/directMessageRealtimeClient';
import type { ProfileSessionContext } from '../services/profileApiClient';
import type { FriendSummary } from '../types/friends';
import type { DirectMessageComposerProps } from '../components/directMessages/DirectMessageComposer/DirectMessageComposer';
import { DirectMessageThreadListItem } from '../components/directMessages/DirectMessageThreadListItem/DirectMessageThreadListItem';
import { DirectMessageThreadPanel } from '../components/directMessages/DirectMessageThreadPanel/DirectMessageThreadPanel';

function isRegisteredSession(
  sessionContext: ProfileSessionContext | null | undefined
): sessionContext is Extract<ProfileSessionContext, { playerType: 'registered_user' }> {
  return sessionContext?.playerType === 'registered_user';
}

function sortMessages(messages: DirectMessage[]) {
  return [...messages].sort((left, right) =>
    left.createdAt === right.createdAt
      ? left.messageId.localeCompare(right.messageId)
      : left.createdAt.localeCompare(right.createdAt)
  );
}

function mergeMessage(messages: DirectMessage[], nextMessage: DirectMessage) {
  const filteredMessages = messages.filter((message) => message.messageId !== nextMessage.messageId);
  return sortMessages([...filteredMessages, nextMessage]);
}

export interface FriendsDirectMessagesPageProps {
  eventClient?: ReturnType<typeof createDirectMessageRealtimeClient>;
  hideThread?: typeof hideDirectMessageThreadRequest;
  initialFriendId?: string | null;
  loadFriends?: typeof getFriendsSummaryRequest;
  loadThread?: typeof getDirectMessageThreadRequest;
  onStatusNotice?: (message: string) => void;
  onThreadOpened?: (friendId: string) => void;
  sendMessage?: typeof sendDirectMessageRequest;
  sessionContext?: ProfileSessionContext | null;
  threadRefreshIntervalMilliseconds?: number;
}

/**
 * Render the direct-message page for registered users.
 */
export function FriendsDirectMessagesPage({
  eventClient,
  hideThread = hideDirectMessageThreadRequest,
  initialFriendId = null,
  loadFriends = getFriendsSummaryRequest,
  loadThread = getDirectMessageThreadRequest,
  onStatusNotice,
  onThreadOpened,
  sendMessage = sendDirectMessageRequest,
  sessionContext = null,
  threadRefreshIntervalMilliseconds = 5000
}: FriendsDirectMessagesPageProps) {
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [currentThread, setCurrentThread] = useState<DirectMessageThreadPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hiddenFriendIds, setHiddenFriendIds] = useState<string[]>([]);
  const [hasDraftMessage, setHasDraftMessage] = useState(false);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const activeEventClient = useState(() => eventClient ?? createDirectMessageRealtimeClient())[0];

  useEffect(() => {
    if (!isRegisteredSession(sessionContext)) {
      startTransition(() => {
        setCurrentThread(null);
        setErrorMessage(null);
        setFriends([]);
        setHasDraftMessage(false);
        setHiddenFriendIds([]);
        setIsLoadingFriends(false);
        setIsLoadingThread(false);
        setIsSending(false);
        setSelectedFriendId(null);
        setStatusMessage(null);
      });
      return;
    }

    let cancelled = false;
    setIsLoadingFriends(true);
    setErrorMessage(null);

    void loadFriends({
      sessionId: sessionContext.sessionId
    })
      .then((result) => {
        if (cancelled) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            setFriends([]);
            setErrorMessage(result.message);
            return;
          }

          setFriends(result.friends);
          setStatusMessage(result.friends.length === 0 ? 'Add friends to start messaging.' : null);
        });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        startTransition(() => {
          setFriends([]);
          setErrorMessage('Direct messages are unavailable right now.');
        });
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingFriends(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loadFriends, sessionContext]);

  useEffect(() => {
    return activeEventClient.subscribe((event: DirectMessageRealtimeEvent) => {
      if (!currentThread || event.threadId !== currentThread.threadId) {
        return;
      }

      startTransition(() => {
        switch (event.type) {
          case 'dm.message.received':
            setCurrentThread((existingThread) =>
              existingThread && existingThread.threadId === event.threadId
                ? {
                    ...existingThread,
                    messages: mergeMessage(existingThread.messages, event.message)
                  }
                : existingThread
            );
            setStatusMessage(null);
            break;
          case 'dm.delivery.pending':
            setStatusMessage('Message stored and pending delivery.');
            break;
          case 'dm.thread.hidden':
            if (event.hiddenLocally && selectedFriendId) {
              setHiddenFriendIds((currentHiddenFriendIds) =>
                currentHiddenFriendIds.includes(selectedFriendId)
                  ? currentHiddenFriendIds
                  : [...currentHiddenFriendIds, selectedFriendId]
              );
              setCurrentThread(null);
              setSelectedFriendId(null);
              setStatusMessage('Conversation hidden locally.');
            }
            break;
        }
      });
    });
  }, [activeEventClient, currentThread, selectedFriendId]);

  const syncThread = useCallback(async (
    friendId: string,
    options: {
      announceLoading?: boolean;
      selectFriend?: boolean;
    } = {}
  ) => {
    /* v8 ignore next 4 -- syncThread is only reached from registered-session UI and effects. */
    if (!isRegisteredSession(sessionContext)) {
      setErrorMessage('Sign in with a registered account to message friends.');
      return;
    }

    if (options.selectFriend !== false) {
      setSelectedFriendId(friendId);
    }
    if (options.announceLoading !== false) {
      setIsLoadingThread(true);
      setStatusMessage('Loading conversation...');
    }
    setErrorMessage(null);

    try {
      const result = await loadThread({
        friendId,
        sessionContext
      });

      startTransition(() => {
        if (result.kind === 'error') {
          setCurrentThread(null);
          setErrorMessage(result.message);
          setStatusMessage(
            result.errorCode === 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE'
              ? 'Chat history unavailable. You can still send a message.'
              : null
          );
          return;
        }

        setCurrentThread({
          ...result.thread,
          messages: sortMessages(result.thread.messages)
        });
        onThreadOpened?.(friendId);
        setHiddenFriendIds((currentHiddenFriendIds) =>
          currentHiddenFriendIds.filter((hiddenFriendId) => hiddenFriendId !== friendId)
        );
        setStatusMessage(result.thread.messages.length === 0 ? 'No messages yet.' : null);
      });
    } catch {
      startTransition(() => {
        setCurrentThread(null);
        setErrorMessage('Direct messages are unavailable right now.');
        if (options.announceLoading !== false) {
          setStatusMessage(null);
        }
      });
    } finally {
      if (options.announceLoading !== false) {
        setIsLoadingThread(false);
      }
    }
  }, [loadThread, onThreadOpened, sessionContext]);

  async function openThread(friendId: string) {
    /* v8 ignore next 4 -- openThread is only invoked from the registered-session thread list UI. */
    await syncThread(friendId);
  }

  useEffect(() => {
    if (!initialFriendId || selectedFriendId || !isRegisteredSession(sessionContext) || friends.length === 0) {
      return;
    }

    if (!friends.some((friend) => friend.userId === initialFriendId)) {
      return;
    }

    void syncThread(initialFriendId);
  }, [friends, initialFriendId, selectedFriendId, sessionContext, syncThread]);

  useEffect(() => {
    if (!selectedFriendId || !isRegisteredSession(sessionContext) || hasDraftMessage || isSending) {
      return;
    }

    const activeFriendId = selectedFriendId;
    let cancelled = false;
    let refreshTimeoutId: number | null = null;
    const shouldRepeatRefresh = threadRefreshIntervalMilliseconds >= 100;

    async function refreshThread() {
      try {
        await syncThread(activeFriendId, {
          announceLoading: false,
          selectFriend: false
        });
      } finally {
        if (!cancelled && shouldRepeatRefresh) {
          refreshTimeoutId = window.setTimeout(() => {
            void refreshThread();
          }, threadRefreshIntervalMilliseconds);
        }
      }
    }

    refreshTimeoutId = window.setTimeout(() => {
      void refreshThread();
    }, threadRefreshIntervalMilliseconds);

    return () => {
      cancelled = true;
      if (refreshTimeoutId !== null) {
        window.clearTimeout(refreshTimeoutId);
      }
    };
  }, [
    hasDraftMessage,
    isSending,
    selectedFriendId,
    sessionContext,
    syncThread,
    threadRefreshIntervalMilliseconds
  ]);

  async function handleHideThread() {
    /* v8 ignore next 3 -- the hide action is only rendered for a registered user with a loaded thread. */
    if (!isRegisteredSession(sessionContext) || !selectedFriendId || !currentThread) {
      return;
    }

    const result = await hideThread({
      friendId: selectedFriendId,
      sessionContext
    });

    if (result.kind === 'error') {
      setErrorMessage(result.message);
      return;
    }

    activeEventClient.publish({
      hiddenLocally: true,
      threadId: currentThread.threadId,
      type: 'dm.thread.hidden'
    });
  }

  async function handleSend(payload: Parameters<DirectMessageComposerProps['onSend']>[0]) {
    /* v8 ignore next 6 -- the composer is only rendered for a selected friend in a registered session. */
    if (!isRegisteredSession(sessionContext) || !selectedFriendId) {
      setErrorMessage('Sign in with a registered account to use direct messages.');
      return {
        clearComposer: false
      };
    }

    setIsSending(true);
    setErrorMessage(null);

    try {
      const result = await sendMessage({
        clientMessageId: payload.clientMessageId,
        content: payload.content,
        friendId: selectedFriendId,
        sessionContext
      });

      if (result.kind === 'success') {
        const nextThread = {
          friendId: selectedFriendId,
          messages: mergeMessage(currentThread?.messages ?? [], result.message),
          threadId: result.message.threadId
        };
        setCurrentThread(nextThread);
        setHiddenFriendIds((currentHiddenFriendIds) =>
          currentHiddenFriendIds.filter((hiddenFriendId) => hiddenFriendId !== selectedFriendId)
        );
        setStatusMessage(
          result.message.deliveryState === 'pending_offline_delivery'
            ? 'Message stored and pending delivery.'
            : null
        );
        onStatusNotice?.(
          result.message.deliveryState === 'pending_offline_delivery'
            ? 'Message stored and pending delivery.'
            : 'Message sent.'
        );
        activeEventClient.publish({
          message: result.message,
          threadId: result.message.threadId,
          type: 'dm.message.received'
        });
        if (result.message.deliveryState === 'pending_offline_delivery') {
          activeEventClient.publish({
            messageId: result.message.messageId,
            recipientId: result.message.recipientId,
            threadId: result.message.threadId,
            type: 'dm.delivery.pending'
          });
        }
        setIsSending(false);
        return {
          clearComposer: true
        };
      }

      if (result.kind === 'duplicate') {
        setStatusMessage('Previous send already delivered. No duplicate was posted.');
        onStatusNotice?.('Previous send already delivered. No duplicate was posted.');
        setIsSending(false);
        return {
          clearComposer: false
        };
      }

      setErrorMessage(result.message);
      onStatusNotice?.(result.message);
      setIsSending(false);
      return {
        clearComposer: false
      };
    } catch {
      setErrorMessage('Direct messages are unavailable right now.');
      onStatusNotice?.('Direct messages are unavailable right now.');
      setIsSending(false);
      return {
        clearComposer: false
      };
    }
  }

  if (!isRegisteredSession(sessionContext)) {
    return (
      <section className="direct-messages-shell" data-testid="direct-messages-placeholder">
        <h2>Direct messages</h2>
        <p>Sign in with a registered account to message friends.</p>
      </section>
    );
  }

  const visibleFriends = friends.filter((friend) => !hiddenFriendIds.includes(friend.userId));
  const hiddenFriends = friends.filter((friend) => hiddenFriendIds.includes(friend.userId));
  const selectedFriend = friends.find((friend) => friend.userId === selectedFriendId) ?? null;

  return (
    <section className="direct-messages-shell">
      <div className="direct-messages-shell__sidebar">
        <div className="direct-messages-shell__header">
          <h2>Direct messages</h2>
          <p>Persistent friend threads with local hide and reconnect-safe delivery status.</p>
        </div>

        {isLoadingFriends ? <p>Loading friends...</p> : null}
        {errorMessage && !selectedFriend ? <p role="alert">{errorMessage}</p> : null}

        {visibleFriends.length === 0 ? (
          <p>{statusMessage ?? 'Add friends to start messaging.'}</p>
        ) : (
          <ul className="direct-messages-shell__thread-list">
            {visibleFriends.map((friend) => (
              <DirectMessageThreadListItem
                friendName={friend.username}
                isSelected={friend.userId === selectedFriendId}
                key={friend.userId}
                onOpen={() => openThread(friend.userId)}
                statusLabel={friend.isOnline ? 'Online now.' : 'Offline right now.'}
              />
            ))}
          </ul>
        )}

        {hiddenFriends.length > 0 ? (
          <>
            <h3>Hidden conversations</h3>
            <ul className="direct-messages-shell__thread-list">
              {hiddenFriends.map((friend) => (
                <DirectMessageThreadListItem
                  friendName={friend.username}
                  isHidden
                  key={friend.userId}
                  onOpen={() => openThread(friend.userId)}
                />
              ))}
            </ul>
          </>
        ) : null}
      </div>

      <div className="direct-messages-shell__panel">
        {selectedFriend ? (
          <DirectMessageThreadPanel
            composerDisabled={false}
            errorMessage={errorMessage}
            friendName={selectedFriend.username}
            friendUserId={selectedFriend.userId}
            isLoading={isLoadingThread}
            isSending={isSending}
            messages={currentThread?.messages ?? []}
            onDraftChange={(draft) => {
              setHasDraftMessage(draft.trim().length > 0);
            }}
            onHideThread={currentThread ? handleHideThread : undefined}
            onSend={handleSend}
            statusMessage={statusMessage}
          />
        ) : (
          <section className="direct-messages-shell__empty-panel">
            <h3>Select a friend</h3>
            <p>Open a friend thread to load history or send a new message.</p>
          </section>
        )}
      </div>
    </section>
  );
}
