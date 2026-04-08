/* Purpose: Render transient toast notifications for newly observed app-level alerts. */
import React, { useEffect } from 'react';
import type { AppNotificationItem } from '../../services/notificationsClient';

const DEFAULT_TOAST_DURATION_MS = 6000;

interface NotificationToastProps {
  durationMs: number;
  item: AppNotificationItem;
  onAction?: (item: AppNotificationItem) => void;
  onDismiss?: (item: AppNotificationItem) => void;
}

export interface NotificationToastsProps {
  durationMs?: number;
  items: AppNotificationItem[];
  onAction?: (item: AppNotificationItem) => void;
  onDismiss?: (item: AppNotificationItem) => void;
}

function NotificationToast({ durationMs, item, onAction, onDismiss }: NotificationToastProps) {
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      onDismiss?.(item);
    }, durationMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [durationMs, item, onDismiss]);

  return (
    <li className="notification-toast" data-testid={`notification-toast-${item.id}`}>
      <button
        className="notification-toast__action"
        data-testid={`notification-toast-action-${item.id}`}
        onClick={() => {
          onAction?.(item);
        }}
        type="button"
      >
        <span className="notification-toast__title">{item.title}</span>
        <span>{item.message}</span>
        <span className="notification-toast__label">{item.actionLabel}</span>
      </button>
      <button
        aria-label={`Dismiss ${item.title}`}
        className="notification-toast__dismiss"
        data-testid={`notification-toast-dismiss-${item.id}`}
        onClick={() => {
          onDismiss?.(item);
        }}
        type="button"
      >
        Dismiss
      </button>
    </li>
  );
}

export function NotificationToasts({
  durationMs = DEFAULT_TOAST_DURATION_MS,
  items,
  onAction,
  onDismiss
}: NotificationToastsProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <aside
      aria-atomic="false"
      aria-live="polite"
      aria-relevant="additions"
      className="notification-toasts"
      data-testid="notification-toasts"
    >
      <ul className="notification-toasts__list">
        {items.map((item) => (
          <NotificationToast
            durationMs={durationMs}
            item={item}
            key={item.id}
            onAction={onAction}
            onDismiss={onDismiss}
          />
        ))}
      </ul>
    </aside>
  );
}
