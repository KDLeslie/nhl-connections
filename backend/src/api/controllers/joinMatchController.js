/* Purpose: Handle UC-05 /matches/join requests and emit accepted/rejected realtime join events. */
import { createMatchStreamId } from '../../realtime/matchChannel.js';
import { toJoinRejectedResponse } from '../errors/joinErrors.js';

/**
 * Create the join-match controller.
 * @param {{
 *   clock?: { now: () => Date },
 *   joinDeduplicationService: ReturnType<import('../../services/joinDeduplicationService.js').createJoinDeduplicationService>,
 *   joinPlacementService: ReturnType<import('../../services/joinPlacementService.js').createJoinPlacementService>,
 *   joinValidationService: ReturnType<import('../../services/joinValidationService.js').createJoinValidationService>,
 *   joinFlowLogger: ReturnType<import('../../observability/logger.js').createJoinFlowLogger>,
 *   matchChannel: ReturnType<import('../../realtime/matchChannel.js').createMatchChannel>
 * }} options
 */
export function createJoinMatchController({
  clock = { now: () => new Date() },
  joinDeduplicationService,
  joinPlacementService,
  joinValidationService,
  joinFlowLogger,
  matchChannel
}) {
  return {
    /**
     * Process one join request.
     * @param {import('express').Request} request
     * @param {import('express').Response} response
     */
    async join(request, response) {
      const occurredAt = clock.now().toISOString();
      const streamId = createMatchStreamId(request.joinPlayer.playerIdentity);

      try {
        const joinRequest = joinValidationService.validateJoinRequest(request.body ?? {});
        const placement = await joinDeduplicationService.resolveOrStore({
          execute: () =>
            joinPlacementService.placePlayer({
              joinRequest,
              player: request.joinPlayer
            }),
          joinRequest,
          playerIdentity: request.joinPlayer.playerIdentity
        });
        const acceptedPayload = {
          currentPlayerId: placement.currentPlayerId ?? null,
          matchId: placement.matchSession.matchId,
          matchStatus: placement.matchStatus,
          playerSlotId: placement.playerSlotId,
          turnId: placement.turnId ?? 'turn-1'
        };

        matchChannel.publish({
          eventType: 'match.join.accepted',
          payload: acceptedPayload,
          streamId
        });
        matchChannel.publish({
          eventType: 'match.state.sync',
          payload: {
            sessionStateSnapshot: placement.sessionStateSnapshot
          },
          streamId
        });
        joinFlowLogger.record({
          eventType: 'join.accepted',
          matchType: joinRequest.matchType,
          metadata: {
            matchId: placement.matchSession.matchId,
            playerSlotId: placement.playerSlotId
          },
          occurredAt,
          playerIdentity: request.joinPlayer.playerIdentity
        });

        response.status(200).json({
          ...acceptedPayload,
          realtimeEndpoint: placement.realtimeEndpoint,
          sessionType: placement.sessionType,
          status: 'accepted'
        });
      } catch (error) {
        const rejected = toJoinRejectedResponse(error);
        matchChannel.publish({
          eventType: 'match.join.rejected',
          payload: {
            message: rejected.body.message,
            reason: rejected.body.reason
          },
          streamId
        });
        joinFlowLogger.record({
          eventType: 'join.rejected',
          metadata: {
            reason: rejected.body.reason
          },
          occurredAt,
          playerIdentity: request.joinPlayer.playerIdentity
        });

        response.status(rejected.status).json(rejected.body);
      }
    }
  };
}
