/* Purpose: Publish chain-history realtime events using the shared match realtime channel. */

import { CHAIN_EVENT_TYPE } from '../realtime/eventTypes.js';

/**
 * Create the chain-history realtime publisher.
 * @param {{
 *   chainEventMapper: ReturnType<import('./chainEventMapper.js').createChainEventMapper>,
 *   chainSnapshotService: ReturnType<import('./chainSnapshotService.js').createChainSnapshotService>,
 *   turnChannel: ReturnType<import('../../realtime/turnChannel.js').createTurnChannel>
 * }} options
 */
export function createChainRealtimeService({
  chainEventMapper,
  chainSnapshotService,
  turnChannel
}) {
  function publish({ eventType, matchId, payload }) {
    return turnChannel.publishTurnGuessEvent({
      eventType,
      matchId,
      payload
    });
  }

  return {
    publishChainUpdated({ matchId }) {
      const snapshot = chainSnapshotService.getSnapshot({
        matchId
      });

      return publish({
        eventType: CHAIN_EVENT_TYPE.UPDATED,
        matchId,
        payload: chainEventMapper.toUpdatedPayload(snapshot)
      });
    },
    publishResyncFailed({ error, matchId }) {
      return publish({
        eventType: CHAIN_EVENT_TYPE.RESYNC_FAILED,
        matchId,
        payload: chainEventMapper.toResyncFailedPayload({
          error,
          matchId
        })
      });
    },
    publishResyncRequired({ matchId, reason }) {
      return publish({
        eventType: CHAIN_EVENT_TYPE.RESYNC_REQUIRED,
        matchId,
        payload: chainEventMapper.toResyncRequiredPayload({
          matchId,
          reason
        })
      });
    }
  };
}
