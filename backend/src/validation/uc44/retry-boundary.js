/* Purpose: Evaluate the inclusive UC-44 automatic-retry boundary at exactly 30.000 seconds. */

import { UC44_RETRY_WINDOW_MS } from './policies.js';

/**
 * Evaluate retry-window status for one elapsed duration.
 * @param {{ elapsedMs: number }} input
 */
export function evaluateRetryBoundary({ elapsedMs }) {
  const safeElapsedMs = Number.isFinite(elapsedMs) ? Math.max(0, Math.trunc(elapsedMs)) : 0;
  const autoRetryActive = safeElapsedMs <= UC44_RETRY_WINDOW_MS;
  const retryWindowRemainingMs = autoRetryActive
    ? Math.max(UC44_RETRY_WINDOW_MS - safeElapsedMs, 0)
    : 0;

  return {
    autoRetryActive,
    boundaryInclusiveMs: UC44_RETRY_WINDOW_MS,
    manualRetryRequired: !autoRetryActive,
    manualRetryStartsWhenElapsedMsGt: UC44_RETRY_WINDOW_MS,
    retryWindowRemainingMs,
    retryWindowRemainingSeconds: autoRetryActive ? Math.ceil(retryWindowRemainingMs / 1_000) : 0
  };
}
