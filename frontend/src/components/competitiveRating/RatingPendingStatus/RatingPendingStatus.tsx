/* Purpose: Render pending or under-review rating status for UC-26. */
import React from 'react';

export interface RatingPendingStatusProps {
  message?: string;
  status?: 'pending' | 'under_adjudication';
}

function resolveHeadline(status: 'pending' | 'under_adjudication') {
  return status === 'under_adjudication' ? 'Rating Under Review' : 'Rating Pending';
}

export function RatingPendingStatus({
  message = 'Rating update pending.',
  status = 'pending'
}: RatingPendingStatusProps) {
  return (
    <section data-testid="rating-pending-status">
      <h3>{resolveHeadline(status)}</h3>
      <p>{message}</p>
    </section>
  );
}
