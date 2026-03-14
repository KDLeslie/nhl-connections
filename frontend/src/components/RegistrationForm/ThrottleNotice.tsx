/* Purpose: Show retry timing guidance whenever the backend temporarily throttles registration. */
import React from 'react';

export interface ThrottleNoticeProps {
  retryAfterHuman?: string;
  retryAfterSeconds?: number;
}

/**
 * Present machine and human retry timing in a player-facing message.
 */
export function ThrottleNotice({
  retryAfterHuman,
  retryAfterSeconds
}: ThrottleNoticeProps) {
  const fallbackMessage =
    typeof retryAfterSeconds === 'number'
      ? `Try again in ${retryAfterSeconds} seconds.`
      : 'Try again later.';

  return (
    <p role="status">
      Registration is temporarily throttled. {retryAfterHuman ?? fallbackMessage}
    </p>
  );
}
