/* Purpose: Record privacy-safe UC-20 invite delivery outcomes for realtime and queued spectate notifications. */
import {
  SPECTATE_DELIVERY_CHANNEL,
  SPECTATE_DELIVERY_STATUS
} from '../models/SpectateInvite.js';

function cloneValue(value) {
  return structuredClone(value);
}

function resolveDeliveryChannel(presence) {
  if (presence?.pushAvailable === false) {
    return SPECTATE_DELIVERY_CHANNEL.IN_APP;
  }

  return presence?.isOnline ? SPECTATE_DELIVERY_CHANNEL.MIXED : SPECTATE_DELIVERY_CHANNEL.PUSH;
}

/**
 * Create the in-process spectate invite notification adapter.
 * @param {{ notificationPublisher?: any, testControls?: { spectateInviteDeliveryFailuresRemaining?: number } }} [options]
 */
export function createSpectateInviteNotifier(options = {}) {
  const { notificationPublisher } = options;
  const notificationsByUserId = new Map();
  const testControls = options.testControls ?? {};

  function appendNotification(userId, notification) {
    const existingNotifications = notificationsByUserId.get(userId) ?? [];
    existingNotifications.push(cloneValue(notification));
    notificationsByUserId.set(userId, existingNotifications);
  }

  function maybeFailDelivery() {
    if (Number(testControls.spectateInviteDeliveryFailuresRemaining ?? 0) <= 0) {
      return;
    }

    testControls.spectateInviteDeliveryFailuresRemaining -= 1;
    throw new Error('SPECTATE_INVITE_DELIVERY_FAILED');
  }

  function buildNotification({ invite, presence, senderDisplayName, status, type }) {
    return {
      deliveryChannel: resolveDeliveryChannel(presence),
      expiresAt: invite.expiresAt,
      friendUserId: invite.friendUserId,
      inviteId: invite.inviteId,
      matchId: invite.matchId,
      senderDisplayName,
      senderUserId: invite.senderUserId,
      status,
      type
    };
  }

  return {
    clear() {
      notificationsByUserId.clear();
    },
    deliverQueuedInvite({ invite, presence, senderDisplayName }) {
      maybeFailDelivery();

      const notification = buildNotification({
        invite,
        presence,
        senderDisplayName,
        status: SPECTATE_DELIVERY_STATUS.DELIVERED,
        type: 'spectate_invite.received'
      });
      appendNotification(invite.friendUserId, notification);

      notificationPublisher?.publish({
        userId: invite.friendUserId,
        eventType: 'notification.spectate_invite.received',
        payload: {
          inviteId: invite.inviteId,
          senderUserId: invite.senderUserId,
          senderDisplayName,
          matchId: invite.matchId,
          expiresAt: invite.expiresAt
        }
      });

      return {
        deliveryChannel: notification.deliveryChannel,
        deliveryStatus: notification.status
      };
    },
    listNotifications(userId) {
      return (notificationsByUserId.get(userId) ?? []).map(cloneValue);
    },
    notifyInvite({ invite, presence, senderDisplayName }) {
      maybeFailDelivery();

      const deliveryStatus = presence?.isOnline
        ? SPECTATE_DELIVERY_STATUS.DELIVERED
        : SPECTATE_DELIVERY_STATUS.QUEUED;
      const notification = buildNotification({
        invite,
        presence,
        senderDisplayName,
        status: deliveryStatus,
        type:
          deliveryStatus === SPECTATE_DELIVERY_STATUS.QUEUED
            ? 'spectate_invite.queued'
            : 'spectate_invite.received'
      });
      appendNotification(invite.friendUserId, notification);

      notificationPublisher?.publish({
        userId: invite.friendUserId,
        eventType: 'notification.spectate_invite.received',
        payload: {
          inviteId: invite.inviteId,
          senderUserId: invite.senderUserId,
          senderDisplayName,
          matchId: invite.matchId,
          expiresAt: invite.expiresAt
        }
      });

      return {
        deliveryChannel: notification.deliveryChannel,
        deliveryStatus
      };
    }
  };
}
