/* Purpose: Render UC-46 reconnect lifecycle and rejection messaging. */
import React from 'react';
import type { ReconnectPhase } from '../../state/reconnectLifecycleState';

export interface ReconnectStatusNoticeProps {
  message?: string | null;
  phase: ReconnectPhase;
}

function defaultMessage(phase: ReconnectPhase) {
  switch (phase) {
    case 'reconnecting':
      return 'Reconnecting to the match...';
    case 'resyncing':
      return 'Resynchronizing match state before rejoining play.';
    case 'rejected_identity_mismatch':
      return 'Reconnect rejected: identity mismatch.';
    case 'rejected_match_not_active':
      return 'Reconnect rejected: match is no longer active.';
    case 'rejected_timer_expired':
      return 'Reconnect rejected: timer expired.';
    default:
      return null;
  }
}

export function ReconnectStatusNotice({ message, phase }: ReconnectStatusNoticeProps) {
  if (phase === 'idle' || phase === 'in_sync') {
    return null;
  }

  const copy = message ?? defaultMessage(phase);
  if (!copy) {
    return null;
  }

  return (
    <section aria-live="polite" data-testid="reconnect-status-notice">
      <p>{copy}</p>
    </section>
  );
}
