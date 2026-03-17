/* Purpose: Render UC-05 join result feedback with retry and alternative actions for accepted and rejected outcomes. */
import React from 'react';
import { JOIN_ACTION_COPY, JOIN_REASON_COPY } from '../../constants/joinCopy';
import type { MatchJoinResult } from '../../services/matchJoin';

export interface JoinMatchStatusProps {
  onAction?: (action: string) => void;
  result: MatchJoinResult | null;
}

function actionLabel(action: string) {
  return JOIN_ACTION_COPY[action] ?? action.replaceAll('_', ' ');
}

/**
 * Render join status feedback.
 */
export function JoinMatchStatus({
  onAction,
  result
}: JoinMatchStatusProps) {
  if (!result) {
    return (
      <section aria-live="polite" data-testid="join-status-idle">
        <p>Choose Random Match or Private Lobby and submit to join.</p>
      </section>
    );
  }

  if (result.status === 'accepted') {
    return (
      <section aria-live="polite" data-testid="join-status-accepted">
        <h3>Joined Match</h3>
        <p>
          Match <strong>{result.matchId}</strong> is <strong>{result.matchStatus}</strong>.
        </p>
        <p>Slot: {result.playerSlotId}</p>
        <p>Session type: {result.sessionType}</p>
      </section>
    );
  }

  const message = JOIN_REASON_COPY[result.reason] ?? result.message;
  const actions = result.options ?? [];

  return (
    <section aria-live="assertive" data-testid="join-status-rejected">
      <h3>Join Rejected</h3>
      <p>{message}</p>
      {actions.length > 0 ? (
        <div>
          {actions.map((action) => (
            <button
              key={action}
              onClick={() => onAction?.(action)}
              type="button"
            >
              {actionLabel(action)}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
