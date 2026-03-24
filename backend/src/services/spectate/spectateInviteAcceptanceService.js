/* Purpose: Validate UC-20 spectate invite acceptance, spectator capacity, and realtime join gating. */
import {
  createSpectateInviteError,
  SPECTATE_INVITE_ERROR_CODES
} from '../../api/errors/spectateInviteErrors.js';
import {
  SPECTATE_INVITE_STATUS,
  isSpectateInviteExpired
} from '../../models/SpectateInvite.js';
import { publishSpectateInviteEvent } from '../../realtime/spectateInviteEvents.js';
import { SPECTATE_INVITE_LIMITS } from './spectateInviteRetryPolicy.js';

/**
 * Create the spectate invite acceptance service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   spectateInviteEventsPublisher: ReturnType<import('../../realtime/spectateInviteEvents.js').createSpectateInviteEventsPublisher>,
 *   spectateInviteMetrics: ReturnType<import('./spectateInviteMetrics.js').createSpectateInviteMetrics>,
 *   spectateInviteRepository: ReturnType<import('./spectateInviteRepository.js').createSpectateInviteRepository>,
 *   spectateRealtimeJoinService: ReturnType<import('./spectateRealtimeJoinService.js').createSpectateRealtimeJoinService>
 * }} options
 */
export function createSpectateInviteAcceptanceService({
  clock,
  matchRuntimeService,
  spectateInviteEventsPublisher,
  spectateInviteMetrics,
  spectateInviteRepository,
  spectateRealtimeJoinService
}) {
  function buildAcceptedResponse(invite) {
    return {
      connected: true,
      inviteId: invite.inviteId,
      matchId: invite.matchId,
      spectatorUserId: invite.friendUserId,
      status: 'accepted'
    };
  }

  function getInviteOrThrow(inviteId, matchId) {
    const invite = spectateInviteRepository.getInvite(inviteId);
    if (!invite || invite.matchId !== matchId) {
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.INVITE_NOT_FOUND);
    }

    return invite;
  }

  function maybeExpireInvite(invite) {
    if (!isSpectateInviteExpired(invite, clock.now())) {
      return invite;
    }

    const expiredInvite = spectateInviteRepository.updateInvite(invite.inviteId, (currentInvite) => ({
      ...currentInvite,
      lastErrorCode: SPECTATE_INVITE_ERROR_CODES.INVITE_EXPIRED,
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

  function publishJoinFailure(invite, errorCode) {
    publishSpectateInviteEvent({
      eventType: 'spectate_invite.join_failed',
      matchId: invite.matchId,
      payload: {
        errorCode,
        inviteId: invite.inviteId,
        matchId: invite.matchId,
        spectatorUserId: invite.friendUserId
      },
      spectateInviteEventsPublisher
    });
  }

  return {
    acceptInvite({ inviteId, matchId, sessionAccountId }) {
      let invite = getInviteOrThrow(inviteId, matchId);
      invite = maybeExpireInvite(invite);

      if (invite.status === SPECTATE_INVITE_STATUS.EXPIRED) {
        publishJoinFailure(invite, SPECTATE_INVITE_ERROR_CODES.INVITE_EXPIRED);
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.INVITE_EXPIRED);
      }

      if (invite.friendUserId !== sessionAccountId) {
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.FORBIDDEN, {
          message: 'Only the invited friend may accept this spectate invite.'
        });
      }

      const existingSession = spectateInviteRepository.findActiveSpectatorSession({
        matchId,
        spectatorUserId: sessionAccountId
      });
      if (existingSession) {
        return buildAcceptedResponse(invite);
      }

      const match = matchRuntimeService.getMatch(matchId);
      if (!match || match.status !== 'active') {
        publishJoinFailure(invite, SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED);
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED);
      }

      const maxSpectators =
        Number.isInteger(match.maxSpectators) && match.maxSpectators > 0
          ? match.maxSpectators
          : SPECTATE_INVITE_LIMITS.maxSpectatorsPerMatch;
      if (spectateInviteRepository.listActiveSpectatorSessions(matchId).length >= maxSpectators) {
        spectateInviteMetrics.recordJoinFailure({
          errorCode: SPECTATE_INVITE_ERROR_CODES.CAPACITY_REACHED,
          matchId,
          recordedAt: clock.now().toISOString(),
          spectatorUserId: sessionAccountId
        });
        publishJoinFailure(invite, SPECTATE_INVITE_ERROR_CODES.CAPACITY_REACHED);
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.CAPACITY_REACHED);
      }

      try {
        spectateRealtimeJoinService.joinSpectator({
          matchId,
          spectatorUserId: sessionAccountId
        });
      } catch (error) {
        if (error?.errorCode) {
          publishJoinFailure(invite, error.errorCode);
        }
        throw error;
      }

      invite = spectateInviteRepository.updateInvite(invite.inviteId, (currentInvite) => ({
        ...currentInvite,
        status: SPECTATE_INVITE_STATUS.ACCEPTED,
        updatedAt: clock.now().toISOString()
      }));

      publishSpectateInviteEvent({
        eventType: 'spectate_invite.accepted',
        matchId,
        payload: {
          connected: true,
          inviteId: invite.inviteId,
          matchId,
          spectatorUserId: sessionAccountId
        },
        spectateInviteEventsPublisher
      });

      return buildAcceptedResponse(invite);
    }
  };
}
