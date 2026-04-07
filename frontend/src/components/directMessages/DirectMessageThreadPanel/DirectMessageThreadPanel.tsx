/* Purpose: Render the UC-24 thread timeline, status, and hide controls around the direct-message composer. */
import React from 'react';
import type { DirectMessage } from '../../../services/directMessages/directMessageClient';
import { DirectMessageComposer } from '../DirectMessageComposer/DirectMessageComposer';

export interface DirectMessageThreadPanelProps {
  composerDisabled?: boolean;
  errorMessage?: string | null;
  friendName: string;
  friendUserId?: string | null;
  isLoading?: boolean;
  isSending?: boolean;
  messages: DirectMessage[];
  onDraftChange?: (draft: string) => void;
  onHideThread?: () => void | Promise<void>;
  onSend: (payload: {
    clientMessageId: string;
    content: string;
  }) => Promise<{ clearComposer?: boolean } | void> | { clearComposer?: boolean } | void;
  statusMessage?: string | null;
}

/**
 * Render one direct-message thread panel.
 */
export function DirectMessageThreadPanel({
  composerDisabled = false,
  errorMessage = null,
  friendName,
  friendUserId = null,
  isLoading = false,
  isSending = false,
  messages,
  onDraftChange,
  onHideThread,
  onSend,
  statusMessage = null
}: DirectMessageThreadPanelProps) {
  function resolveSenderLabel(senderId: string) {
    if (friendUserId && senderId === friendUserId) {
      return friendName;
    }

    if (friendUserId) {
      return 'You';
    }

    return senderId;
  }

  return (
    <section className="direct-message-thread-panel">
      <div className="direct-message-thread-panel__header">
        <div>
          <h3>{friendName}</h3>
          <p>Persistent friend messages and reconnect-safe delivery updates.</p>
        </div>
        {onHideThread ? (
          <button
            onClick={() => {
              void onHideThread();
            }}
            type="button"
          >
            Hide conversation
          </button>
        ) : null}
      </div>

      {statusMessage ? <p role="status">{statusMessage}</p> : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}

      {isLoading ? (
        <p>Loading conversation...</p>
      ) : messages.length === 0 ? (
        <p>No messages yet.</p>
      ) : (
        <ol className="direct-message-thread-panel__messages">
          {messages.map((message) => (
            <li className="direct-message-thread-panel__message" key={message.messageId}>
              <div className="direct-message-thread-panel__message-meta">
                <strong>{resolveSenderLabel(message.senderId)}</strong>
                <span>{message.deliveryState}</span>
              </div>
              <p>{message.content}</p>
            </li>
          ))}
        </ol>
      )}

      <DirectMessageComposer
        disabled={composerDisabled}
        isSending={isSending}
        onDraftChange={onDraftChange}
        onSend={onSend}
      />
    </section>
  );
}
