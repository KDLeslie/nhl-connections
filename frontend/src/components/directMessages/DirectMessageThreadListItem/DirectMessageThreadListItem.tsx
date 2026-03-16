/* Purpose: Render one UC-24 friend thread entry with open and reopen affordances. */
import React from 'react';

export interface DirectMessageThreadListItemProps {
  friendName: string;
  isHidden?: boolean;
  isSelected?: boolean;
  lastMessagePreview?: string | null;
  onOpen?: () => void | Promise<void>;
  statusLabel?: string | null;
}

/**
 * Render one direct-message thread list entry.
 */
export function DirectMessageThreadListItem({
  friendName,
  isHidden = false,
  isSelected = false,
  lastMessagePreview = null,
  onOpen,
  statusLabel = null
}: DirectMessageThreadListItemProps) {
  return (
    <li
      className={`direct-message-thread-list-item${isSelected ? ' direct-message-thread-list-item--selected' : ''}`}
    >
      <div>
        <p className="direct-message-thread-list-item__name">{friendName}</p>
        <p className="direct-message-thread-list-item__meta">
          {statusLabel ?? (isHidden ? 'Hidden locally.' : 'Ready to chat.')}
        </p>
        {lastMessagePreview ? (
          <p className="direct-message-thread-list-item__preview">{lastMessagePreview}</p>
        ) : null}
      </div>
      <button
        onClick={() => {
          void onOpen?.();
        }}
        type="button"
      >
        {isHidden ? `Reopen ${friendName}` : `Open ${friendName}`}
      </button>
    </li>
  );
}

