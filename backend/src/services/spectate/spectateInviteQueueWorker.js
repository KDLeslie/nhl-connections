/* Purpose: Deliver queued UC-20 spectate invites when offline friends reconnect before expiry. */
import {
  SPECTATE_DELIVERY_STATUS,
  SPECTATE_INVITE_STATUS,
  isSpectateInviteExpired
} from '../../models/SpectateInvite.js';
import { publishSpectateInviteEvent } from '../../realtime/spectateInviteEvents.js';

/**
 * Create the queued spectate invite delivery worker.
 * @param {{
 *   clock: { now: () => Date },
 *   friendsPresenceService: ReturnType<import('../friends/friendsPresenceService.js').createFriendsPresenceService>,
 *   spectateInviteEventsPublisher: ReturnType<import('../../realtime/spectateInviteEvents.js').createSpectateInviteEventsPublisher>,
 *   spectateInviteMetrics: ReturnType<import('./spectateInviteMetrics.js').createSpectateInviteMetrics>,
 *   spectateInviteNotifier: ReturnType<import('../../notifications/spectateInviteNotifier.js').createSpectateInviteNotifier>,
 *   spectateInviteRepository: ReturnType<import('./spectateInviteRepository.js').createSpectateInviteRepository>
 * }} options
 */
export function createSpectateInviteQueueWorker({
  clock,
  friendsPresenceService,
  spectateInviteEventsPublisher,
  spectateInviteMetrics,
  spectateInviteNotifier,
  spectateInviteRepository
}) {
  function resolveSenderDisplayName(senderUserId) {
    try {
      const presenceDisplayName = friendsPresenceService.getPresence(senderUserId)?.displayName;
      if (typeof presenceDisplayName === 'string' && presenceDisplayName.trim().length > 0) {
        return presenceDisplayName.trim();
      }
    } catch {
      // fall through
    }

    return 'Registered player';
  }

  function expireInvite(invite) {
    const expiredInvite = spectateInviteRepository.updateInvite(invite.inviteId, (currentInvite) => ({
      ...currentInvite,
      lastErrorCode: 'INVITE_EXPIRED',
      status: SPECTATE_INVITE_STATUS.EXPIRED,
      updatedAt: clock.now().toISOString()
    }));

    publishSpectateInviteEvent({
      eventType: 'spectate_invite.expired',
      matchId: invite.matchId,
      payload: {
        expiresAt: invite.expiresAt,
        friendUserId: invite.friendUserId,
        inviteId: invite.inviteId,
        matchId: invite.matchId
      },
      spectateInviteEventsPublisher
    });

    return expiredInvite;
  }

  return {
    deliverQueuedInvites({ friendUserId }) {
      const presence = friendsPresenceService.getPresence(friendUserId);
      const queuedInvites = spectateInviteRepository
        .listInvitesForFriend(friendUserId)
        .filter((invite) => invite.status === SPECTATE_INVITE_STATUS.QUEUED);

      spectateInviteMetrics.recordQueueDepth({
        depth: queuedInvites.length,
        friendUserId,
        recordedAt: clock.now().toISOString()
      });

      if (!presence?.isOnline) {
        return [];
      }

      const deliveredInvites = [];
      for (const invite of queuedInvites) {
        if (isSpectateInviteExpired(invite, clock.now())) {
          expireInvite(invite);
          continue;
        }

        const delivery = spectateInviteNotifier.deliverQueuedInvite({
          invite,
          presence,
          senderDisplayName: resolveSenderDisplayName(invite.senderUserId)
        });
        const deliveredAt = clock.now().toISOString();
        const deliveredInvite = spectateInviteRepository.updateInvite(
          invite.inviteId,
          (currentInvite) => ({
            ...currentInvite,
            deliveryChannel: delivery.deliveryChannel,
            deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
            status: SPECTATE_INVITE_STATUS.DELIVERED,
            updatedAt: deliveredAt
          })
        );

        publishSpectateInviteEvent({
          eventType: 'spectate_invite.sent',
          matchId: invite.matchId,
          payload: {
            deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
            expiresAt: invite.expiresAt,
            friendUserId: invite.friendUserId,
            inviteId: invite.inviteId,
            matchId: invite.matchId,
            senderUserId: invite.senderUserId
          },
          spectateInviteEventsPublisher
        });
        spectateInviteMetrics.recordDelivery({
          deliveryStatus: SPECTATE_DELIVERY_STATUS.DELIVERED,
          inviteId: invite.inviteId,
          matchId: invite.matchId,
          recordedAt: deliveredAt
        });

        deliveredInvites.push(deliveredInvite);
      }

      return deliveredInvites;
    }
  };
}
