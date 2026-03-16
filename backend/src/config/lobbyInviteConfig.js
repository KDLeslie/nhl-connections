/* Purpose: Define invite lifecycle, reservation, channel, and SLA settings for UC-19 lobby invites. */

export const LOBBY_INVITE_CONFIG = Object.freeze({
  acceptanceTimeoutMilliseconds: 5_000,
  defaultDeliveryChannels: ['in_app', 'push'],
  deliveryTimeoutMilliseconds: 5_000,
  expiryHours: 24,
  reservationWindowSeconds: 120
});
