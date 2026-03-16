/* Purpose: Render ordered lobby-chat history with a read-only lock-state banner for UC-23. */
import React from 'react';
import type { LobbyChatMessage } from '../../../services/lobbyChat/lobbyChatClient';

function sortMessages(messages: LobbyChatMessage[]) {
  return [...messages].sort((left, right) => left.deliverySequence - right.deliverySequence);
}

export interface LobbyChatHistoryProps {
  emptyMessage?: string;
  isLocked?: boolean;
  lockedMessage?: string;
  messages?: LobbyChatMessage[];
}

/**
 * Render the ordered lobby-chat timeline.
 */
export function LobbyChatHistory({
  emptyMessage = 'No lobby messages yet. Start the conversation.',
  isLocked = false,
  lockedMessage = 'Lobby chat is locked for this match.',
  messages = []
}: LobbyChatHistoryProps) {
  const orderedMessages = sortMessages(messages);

  return (
    <section className="lobby-chat-history">
      <div className="lobby-chat-history__header">
        <h3>Lobby chat</h3>
        {isLocked ? <span className="lobby-chat-history__lock">{lockedMessage}</span> : null}
      </div>
      {orderedMessages.length === 0 ? (
        <p>{emptyMessage}</p>
      ) : (
        <ol className="lobby-chat-history__list">
          {orderedMessages.map((message) => (
            <li className="lobby-chat-history__item" key={message.messageId}>
              <div className="lobby-chat-history__meta">
                <strong>{message.senderDisplayName}</strong>
                <span>#{message.deliverySequence}</span>
                <time dateTime={message.createdAt}>
                  {new Date(message.createdAt).toLocaleTimeString()}
                </time>
              </div>
              <p>{message.content}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
