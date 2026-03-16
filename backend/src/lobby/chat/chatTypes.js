/* Purpose: Define stable lobby-chat runtime constants and clone helpers for UC-23. */

export const CHAT_STREAM_STATUS = Object.freeze({
  ACTIVE: 'active',
  ENDED: 'ended',
  LOCKED: 'locked'
});

export const CHAT_PERMISSION_STATE = Object.freeze({
  ALLOWED: 'allowed',
  BANNED: 'banned',
  MUTED: 'muted'
});

export const CHAT_SUBMISSION_STATUS = Object.freeze({
  ACCEPTED: 'accepted',
  DUPLICATE_SUPPRESSED: 'duplicate_suppressed',
  QUEUED_FOR_RECONNECT: 'queued_for_reconnect',
  REJECTED_LOCKED: 'rejected_locked',
  REJECTED_MODERATION: 'rejected_moderation',
  REJECTED_PERMISSION: 'rejected_permission',
  REJECTED_RATE_LIMITED: 'rejected_rate_limited',
  REJECTED_UNAVAILABLE: 'rejected_unavailable',
  REJECTED_VALIDATION: 'rejected_validation'
});

export const CHAT_RETRY_STATUS = Object.freeze({
  EXPIRED: 'expired',
  FAILED: 'failed',
  PENDING: 'pending',
  SENT: 'sent'
});

/**
 * Clone lobby-chat values before returning them to callers.
 * @param {unknown} value
 */
export function cloneChatValue(value) {
  return value === undefined ? undefined : structuredClone(value);
}
