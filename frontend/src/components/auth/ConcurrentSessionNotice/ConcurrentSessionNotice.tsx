/* Purpose: Explain concurrent-session replacement outcomes with deterministic support guidance. */
import React from 'react';

export interface ConcurrentSessionNoticeProps {
  displacedSessionAt: string;
  recommendedNextAction: string;
  supportReference: string;
}

/**
 * Render the concurrent-session replacement notice.
 */
export function ConcurrentSessionNotice({
  displacedSessionAt,
  recommendedNextAction,
  supportReference
}: ConcurrentSessionNoticeProps) {
  return (
    <aside>
      <h2>Previous Session Replaced</h2>
      <p>Your last active session was displaced at {displacedSessionAt}.</p>
      <p>Next step: {recommendedNextAction.replaceAll('_', ' ')}.</p>
      <p>Support reference: {supportReference}</p>
    </aside>
  );
}
