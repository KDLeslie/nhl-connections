/* Purpose: Centralize UC-44 invalid-submission lifecycle, retry, and signal policy values. */

export const UC44_MESSAGE_AUTO_DISMISS_MS = 3_000;
export const UC44_MESSAGE_AUTO_DISMISS_SECONDS = UC44_MESSAGE_AUTO_DISMISS_MS / 1_000;
export const UC44_RETRY_WINDOW_MS = 30_000;
export const UC44_TIMER_BEHAVIOR = 'running_unchanged';
export const UC44_RETRY_REASON_CODE = 'validation_unavailable';

export const UC44_SIGNAL_TYPE = Object.freeze({
  REJECTED_REASON_CATEGORY: 'rejected_reason_category',
  RETRY_TERMINAL_OUTCOME: 'retry_terminal_outcome',
  TIMER_INTEGRITY_OUTCOME: 'timer_integrity_outcome'
});
