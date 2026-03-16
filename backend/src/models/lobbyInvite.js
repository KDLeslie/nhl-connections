/* Purpose: Normalize lobby-friend invite state, delivery attempts, and friend presence snapshots for UC-19. */
import { randomUUID } from 'node:crypto';
import { LOBBY_INVITE_CONFIG } from '../config/lobbyInviteConfig.js';

export const FRIEND_PRESENCE_STATUS = Object.freeze({
  OFFLINE: 'offline',
  ONLINE: 'online'
});

export const INVITE_DELIVERY_CHANNEL = Object.freeze({
  IN_APP: 'in_app',
  PUSH: 'push'
});

export const INVITE_DELIVERY_STATUS = Object.freeze({
  FAILED: 'failed',
  QUEUED: 'queued',
  SENT: 'sent'
});

export const LOBBY_INVITE_STATUS = Object.freeze({
  ACCEPTED: 'accepted',
  DELIVERED: 'delivered',
  EXPIRED: 'expired',
  FAILED: 'failed',
  PENDING: 'pending'
});

function addHours(isoTimestamp, hours) {
  return new Date(new Date(isoTimestamp).getTime() + (hours * 60 * 60 * 1000)).toISOString();
}

function addSeconds(isoTimestamp, seconds) {
  return new Date(new Date(isoTimestamp).getTime() + (seconds * 1000)).toISOString();
}

/**
 * Create a stable friend-presence snapshot.
 * @param {{
 *   displayName: string,
 *   lastSeenAt?: string | null,
 *   onlineStatus: 'online' | 'offline',
 *   playerId: string,
 *   pushAvailable?: boolean
 * }} options
 */
export function createFriendPresence({
  displayName,
  lastSeenAt = null,
  onlineStatus,
  playerId,
  pushAvailable = true
}) {
  return {
    displayName,
    lastSeenAt,
    onlineStatus,
    playerId,
    pushAvailable
  };
}

/**
 * Create a stable delivery-attempt record for an invite.
 * @param {{
 *   attemptCount?: number,
 *   channel: 'in_app' | 'push',
 *   deliveryId?: string,
 *   inviteId: string,
 *   lastAttemptAt: string,
 *   status: 'queued' | 'sent' | 'failed'
 * }} options
 */
export function createInviteDelivery({
  attemptCount = 1,
  channel,
  deliveryId = randomUUID(),
  inviteId,
  lastAttemptAt,
  status
}) {
  return {
    attemptCount,
    channel,
    deliveryId,
    inviteId,
    lastAttemptAt,
    status
  };
}

/**
 * Create a stable lobby invite record.
 * @param {{
 *   acceptedAt?: string | null,
 *   createdAt: string,
 *   deliveries?: Array<ReturnType<typeof createInviteDelivery>>,
 *   expiresAt?: string,
 *   friendPlayerId: string,
 *   inviteId?: string,
 *   lobbyId: string,
 *   message?: string | null,
 *   reservationExpiresAt?: string | null,
 *   senderPlayerId: string,
 *   status?: 'pending' | 'delivered' | 'accepted' | 'expired' | 'failed'
 * }} options
 */
export function createLobbyInviteRecord({
  acceptedAt = null,
  createdAt,
  deliveries = [],
  expiresAt = addHours(createdAt, LOBBY_INVITE_CONFIG.expiryHours),
  friendPlayerId,
  inviteId = randomUUID(),
  lobbyId,
  message = null,
  reservationExpiresAt = null,
  senderPlayerId,
  status = LOBBY_INVITE_STATUS.PENDING
}) {
  return {
    acceptedAt,
    createdAt,
    deliveries,
    expiresAt,
    friendPlayerId,
    inviteId,
    lobbyId,
    message,
    reservationExpiresAt,
    senderPlayerId,
    status
  };
}

/**
 * Return true when the invite lifetime has elapsed.
 * @param {{ expiresAt: string }} invite
 * @param {Date} currentTime
 */
export function isInviteExpired(invite, currentTime) {
  return new Date(invite.expiresAt).getTime() <= currentTime.getTime();
}

/**
 * Return true when the accepted invite still has a live reservation.
 * @param {{ reservationExpiresAt?: string | null }} invite
 * @param {Date} currentTime
 */
export function isReservationActive(invite, currentTime) {
  return (
    typeof invite.reservationExpiresAt === 'string' &&
    new Date(invite.reservationExpiresAt).getTime() > currentTime.getTime()
  );
}

/**
 * Return the reservation expiry timestamp for a newly accepted invite.
 * @param {string} acceptedAt
 */
export function createReservationExpiry(acceptedAt) {
  return addSeconds(acceptedAt, LOBBY_INVITE_CONFIG.reservationWindowSeconds);
}
