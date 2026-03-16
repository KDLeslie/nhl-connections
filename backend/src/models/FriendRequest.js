/* Purpose: Normalize friend-request lifecycle state and expiry defaults for UC-21. */
import { randomUUID } from 'node:crypto';

export const FRIEND_REQUEST_STATUS = Object.freeze({
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  EXPIRED: 'expired',
  PENDING: 'pending'
});

const FRIEND_REQUEST_EXPIRY_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

function createExpiry(createdAt) {
  return new Date(new Date(createdAt).getTime() + FRIEND_REQUEST_EXPIRY_MILLISECONDS).toISOString();
}

/**
 * Create a stable friend-request record.
 * @param {{
 *   createdAt?: string,
 *   expiresAt?: string,
 *   recipientUserId: string,
 *   requestId?: string,
 *   requesterUserId: string,
 *   status?: string,
 *   updatedAt?: string
 * }} options
 */
export function createFriendRequest({
  createdAt = new Date().toISOString(),
  expiresAt,
  recipientUserId,
  requestId = randomUUID(),
  requesterUserId,
  status = FRIEND_REQUEST_STATUS.PENDING,
  updatedAt
}) {
  return {
    createdAt,
    expiresAt: expiresAt ?? createExpiry(createdAt),
    recipientUserId,
    requestId,
    requesterUserId,
    status,
    updatedAt: updatedAt ?? createdAt
  };
}

/**
 * Return true when a friend request should be considered expired.
 * @param {{ expiresAt: string }} request
 * @param {Date} referenceTime
 */
export function isFriendRequestExpired(request, referenceTime) {
  return new Date(request.expiresAt).getTime() <= referenceTime.getTime();
}

