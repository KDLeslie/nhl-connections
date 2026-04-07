/* Purpose: Render a shared app-level notifications tray for invites, friend requests, and chat alerts. */
import React from 'react';
import type { AppNotificationItem } from '../../services/notificationsClient';

export interface NotificationsTrayProps {
  isOpen?: boolean;
  items: AppNotificationItem[];
  onAction?: (item: AppNotificationItem) => void;
  onDismiss?: (item: AppNotificationItem) => void;
  onToggle?: () => void;
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString();
}

/**
 * Render the notification toggle and its current item list.
 */
export function NotificationsTray({
  isOpen = false,
  items,
  onAction,
  onDismiss,
  onToggle
}: NotificationsTrayProps) {
  return (
    <section className="notifications-tray" data-testid="notifications-tray">
      <button
        aria-expanded={isOpen}
        className="notifications-tray__toggle"
        onClick={() => {
          onToggle?.();
        }}
        type="button"
      >
        Notifications
        {items.length > 0 ? (
          <span className="notifications-tray__count" data-testid="notifications-count">
            {items.length}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="notifications-tray__panel" role="dialog" aria-label="Notifications panel">
          <h2>Notifications</h2>
          {items.length === 0 ? (
            <p>No notifications right now.</p>
          ) : (
            <ul className="notifications-tray__list">
              {items.map((item) => (
                <li className="notifications-tray__item" key={item.id}>
                  <div>
                    <p className="notifications-tray__title">{item.title}</p>
                    <p>{item.message}</p>
                    <p className="notifications-tray__time">{formatTimestamp(item.createdAt)}</p>
                  </div>
                  <div className="notifications-tray__actions">
                    <button
                      onClick={() => {
                        onAction?.(item);
                      }}
                      type="button"
                    >
                      {item.actionLabel}
                    </button>
                    <button
                      className="notifications-tray__dismiss"
                      onClick={() => {
                        onDismiss?.(item);
                      }}
                      type="button"
                    >
                      Dismiss
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
