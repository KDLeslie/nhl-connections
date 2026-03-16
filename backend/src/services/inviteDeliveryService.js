/* Purpose: Orchestrate reliable invite delivery, queueing, and retry-safe notification outcomes for UC-19. */
import {
  createInviteDelivery,
  FRIEND_PRESENCE_STATUS,
  INVITE_DELIVERY_CHANNEL,
  INVITE_DELIVERY_STATUS,
  LOBBY_INVITE_STATUS
} from '../models/lobbyInvite.js';
import { createLobbyInviteStreamId } from './realtime/lobbyInviteEvents.js';

function getDeliveryChannels(presence) {
  return presence.pushAvailable
    ? [INVITE_DELIVERY_CHANNEL.IN_APP, INVITE_DELIVERY_CHANNEL.PUSH]
    : [INVITE_DELIVERY_CHANNEL.IN_APP];
}

/**
 * Create the invite-delivery orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   lobbyInviteEventsPublisher: ReturnType<import('./realtime/lobbyInviteEvents.js').createLobbyInviteEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   testControls?: { lobbyInviteDeliveryFailuresRemaining?: number }
 * }} options
 */
export function createInviteDeliveryService({
  clock,
  lobbyInviteEventsPublisher,
  lobbyRepository,
  testControls = {}
}) {
  function publishInviteEvent(streamIds, eventType, payload) {
    if (!lobbyInviteEventsPublisher) {
      return;
    }

    for (const streamId of streamIds) {
      lobbyInviteEventsPublisher.publish({
        eventType,
        payload,
        streamId
      });
    }
  }

  function createStreamIds(invite) {
    return [
      createLobbyInviteStreamId({
        accountId: invite.senderPlayerId
      }),
      createLobbyInviteStreamId({
        accountId: invite.friendPlayerId
      })
    ];
  }

  function getAttemptCount(invite, channel) {
    return invite.deliveries.filter((delivery) => delivery.channel === channel).length + 1;
  }

  function createDeliveries(invite, channels, lastAttemptAt, status) {
    return channels.map((channel) =>
      createInviteDelivery({
        attemptCount: getAttemptCount(invite, channel),
        channel,
        inviteId: invite.inviteId,
        lastAttemptAt,
        status
      })
    );
  }

  function shouldFailDelivery() {
    if (Number(testControls.lobbyInviteDeliveryFailuresRemaining ?? 0) <= 0) {
      return false;
    }

    testControls.lobbyInviteDeliveryFailuresRemaining -= 1;
    return true;
  }

  return {
    deliverInvite({ invite, presence }) {
      const deliveryChannels = getDeliveryChannels(presence);
      const attemptedAt = clock.now().toISOString();
      const streamIds = createStreamIds(invite);

      publishInviteEvent(streamIds, 'lobby_invite.sent', {
        deliveryChannels,
        friendId: invite.friendPlayerId,
        inviteId: invite.inviteId,
        lobbyId: invite.lobbyId
      });

      if (presence.onlineStatus === FRIEND_PRESENCE_STATUS.OFFLINE) {
        const queuedDeliveries = createDeliveries(
          invite,
          deliveryChannels,
          attemptedAt,
          INVITE_DELIVERY_STATUS.QUEUED
        );

        return lobbyRepository.updateInvite(invite.inviteId, (currentInvite) => ({
          ...currentInvite,
          deliveries: currentInvite.deliveries.concat(queuedDeliveries),
          status: LOBBY_INVITE_STATUS.PENDING
        }));
      }

      if (shouldFailDelivery()) {
        const failedDeliveries = createDeliveries(
          invite,
          deliveryChannels,
          attemptedAt,
          INVITE_DELIVERY_STATUS.FAILED
        );
        const failedInvite = lobbyRepository.updateInvite(invite.inviteId, (currentInvite) => ({
          ...currentInvite,
          deliveries: currentInvite.deliveries.concat(failedDeliveries),
          status: LOBBY_INVITE_STATUS.FAILED
        }));

        publishInviteEvent(streamIds, 'lobby_invite.failed', {
          channel: deliveryChannels[0],
          friendId: invite.friendPlayerId,
          inviteId: invite.inviteId,
          reason: 'DELIVERY_FAILED',
          retryable: true
        });

        return failedInvite;
      }

      const sentDeliveries = createDeliveries(
        invite,
        deliveryChannels,
        attemptedAt,
        INVITE_DELIVERY_STATUS.SENT
      );
      const deliveredInvite = lobbyRepository.updateInvite(invite.inviteId, (currentInvite) => ({
        ...currentInvite,
        deliveries: currentInvite.deliveries.concat(sentDeliveries),
        status: LOBBY_INVITE_STATUS.DELIVERED
      }));

      for (const channel of deliveryChannels) {
        publishInviteEvent(streamIds, 'lobby_invite.delivered', {
          channel,
          deliveredAt: attemptedAt,
          friendId: invite.friendPlayerId,
          inviteId: invite.inviteId
        });
      }

      return deliveredInvite;
    }
  };
}
