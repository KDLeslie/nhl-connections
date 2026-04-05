/* Purpose: Provide UC-46 timeout-result dissemination timing constants. */

export const TIMEOUT_RESULT_DELIVERY_DEADLINE_MS = 2000;

export function createTimeoutResultPolicy() {
  return {
    deliveryDeadlineMs: TIMEOUT_RESULT_DELIVERY_DEADLINE_MS
  };
}
