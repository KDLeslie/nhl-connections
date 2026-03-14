/* Purpose: Explain why profile availability blocked gameplay access and what must be restored. */
import React from 'react';

export interface ProfileRetryNoticeProps {
  message: string;
  missingRequiredGroups: string[];
}

/**
 * Render the profile-retry notice.
 */
export function ProfileRetryNotice({
  message,
  missingRequiredGroups
}: ProfileRetryNoticeProps) {
  return (
    <aside>
      <h2>Profile Access Delayed</h2>
      <p>{message}</p>
      <p>Missing groups: {missingRequiredGroups.join(', ') || 'none'}.</p>
    </aside>
  );
}
