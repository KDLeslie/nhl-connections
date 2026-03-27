/* Purpose: Render UC-44 validation-unavailable retry status with automatic and manual retry guidance. */

import React from 'react';
import type { SubmissionRetryStatusResult } from '../../../../services/turnSubmission';

export interface ValidationRetryStatusProps {
  onRetryNow?: () => void;
  retryStatus: SubmissionRetryStatusResult;
}

function resolveRetryMessage(retryStatus: SubmissionRetryStatusResult) {
  if (retryStatus.validationStatus === 'recovered') {
    return 'Validation recovered. Submit the player again when you are ready.';
  }

  if (retryStatus.validationStatus === 'ready_for_manual_retry') {
    return 'Validation is still unavailable. Retry now when you are ready.';
  }

  return `Validation is temporarily unavailable. Automatic retry remains active for ${retryStatus.retryWindowRemainingSeconds ?? 0} more second(s).`;
}

/**
 * Render the current retry-window status.
 */
export function ValidationRetryStatus({
  onRetryNow,
  retryStatus
}: ValidationRetryStatusProps) {
  return (
    <section aria-live="polite" data-testid="validation-retry-status">
      <p>{resolveRetryMessage(retryStatus)}</p>
      {retryStatus.validationStatus === 'ready_for_manual_retry' && onRetryNow ? (
        <button onClick={onRetryNow} type="button">
          Retry now
        </button>
      ) : null}
    </section>
  );
}
