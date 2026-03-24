/* Purpose: Normalize UC-20 spectate invite lifecycle state, delivery metadata, and expiry rules. */
import { randomUUID } from 'node:crypto';

const DEFAULT_EXPIRY_HOURS = 24;

export const SPECTATE_DELIVERY_CHANNEL = Object.freeze({
  IN_APP: 'in_app',
  MIXED: 'mixed',
  PUSH: 'push'
});

export const SPECTATE_DELIVERY_STATUS = Object.freeze({
  DELIVERED: 'delivered',
  FAILED: 'failed',
  QUEUED: 'queued'
});

export const SPECTATE_INVITE_STATUS = Object.freeze({
  ACCEPTED: 'accepted',
  DELIVERED: 'delivered',
  EXPIRED: 'expired',
  FAILED: 'failed',
  QUEUED: 'queued',
  REJECTED: 'rejected'
});

function addHours(isoTimestamp, hours) {
  return new Date(new Date(isoTimestamp).getTime() + (hours * 60 * 60 * 1000)).toISOString();
}

/**
 * Map a delivery outcome to its persisted invite status.
 * @param {'delivered' | 'failed' | 'queued'} deliveryStatus
 */
export function resolveSpectateInviteStatusFromDelivery(deliveryStatus) {
  switch (deliveryStatus) {
    case SPECTATE_DELIVERY_STATUS.DELIVERED:
      return SPECTATE_INVITE_STATUS.DELIVERED;
    case SPECTATE_DELIVERY_STATUS.QUEUED:
      return SPECTATE_INVITE_STATUS.QUEUED;
    default:
      return SPECTATE_INVITE_STATUS.FAILED;
  }
}

/**
 * Create a stable spectate invite record.
 * @param {{
 *   createdAt: string,
 *   deliveryChannel?: 'in_app' | 'mixed' | 'push',
 *   deliveryStatus?: 'delivered' | 'failed' | 'queued',
 *   expiresAt?: string,
 *   friendUserId: string,
 *   inviteId?: string,
 *   lastErrorCode?: string | null,
 *   matchId: string,
 *   senderUserId: string,
 *   status?: 'accepted' | 'delivered' | 'expired' | 'failed' | 'queued' | 'rejected',
 *   updatedAt?: string
 * }} options
 */
export function createSpectateInviteRecord({
  createdAt,
  deliveryChannel = SPECTATE_DELIVERY_CHANNEL.MIXED,
  deliveryStatus = SPECTATE_DELIVERY_STATUS.DELIVERED,
  expiresAt = addHours(createdAt, DEFAULT_EXPIRY_HOURS),
  friendUserId,
  inviteId = randomUUID(),
  lastErrorCode = null,
  matchId,
  senderUserId,
  status = resolveSpectateInviteStatusFromDelivery(deliveryStatus),
  updatedAt = createdAt
}) {
  return {
    createdAt,
    deliveryChannel,
    deliveryStatus,
    expiresAt,
    friendUserId,
    inviteId,
    lastErrorCode,
    matchId,
    senderUserId,
    status,
    updatedAt
  };
}

/**
 * Return true when the invite lifetime has elapsed.
 * @param {{ expiresAt: string }} invite
 * @param {Date} currentTime
 */
export function isSpectateInviteExpired(invite, currentTime) {
  return new Date(invite.expiresAt).getTime() <= currentTime.getTime();
}

/**
 * Return true when the invite can still be accepted or retried.
 * @param {{
 *   expiresAt: string,
 *   status: string
 * }} invite
 * @param {Date} currentTime
 */
export function isSpectateInviteActive(invite, currentTime) {
  if (isSpectateInviteExpired(invite, currentTime)) {
    return false;
  }

  return [
    SPECTATE_INVITE_STATUS.DELIVERED,
    SPECTATE_INVITE_STATUS.FAILED,
    SPECTATE_INVITE_STATUS.QUEUED
  ].includes(invite.status);
}
