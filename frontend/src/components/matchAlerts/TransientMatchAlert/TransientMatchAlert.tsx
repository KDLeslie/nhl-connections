import React from 'react';

export interface TransientMatchAlertProps {
  body: string;
  kind?: 'info' | 'warning';
  testId?: string;
  title: string;
}

/**
 * Render one short-lived match alert popup used by powerup and validation warning flows.
 */
export function TransientMatchAlert({
  body,
  kind = 'info',
  testId = 'match-transient-alert',
  title
}: TransientMatchAlertProps) {
  return (
    <section
      aria-live="polite"
      className={`match-transient-alert match-transient-alert--${kind}`}
      data-testid={testId}
      role="status"
    >
      <p className="match-transient-alert__title">{title}</p>
      <p className="match-transient-alert__body">{body}</p>
    </section>
  );
}