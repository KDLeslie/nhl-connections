/* Purpose: Handle explicit chain resynchronization requests and emit realtime recovery signals. */

/**
 * Create chain resync orchestration.
 * @param {{
 *   chainRealtimeService: ReturnType<import('./chainRealtimeService.js').createChainRealtimeService>,
 *   chainSnapshotService: ReturnType<import('./chainSnapshotService.js').createChainSnapshotService>
 * }} options
 */
export function createChainResyncService({
  chainRealtimeService,
  chainSnapshotService
}) {
  return {
    requestResync({
      actor,
      matchId,
      participantId,
      reason = 'mismatch',
      requestContext = 'resync'
    }) {
      if (requestContext === 'resync') {
        chainRealtimeService.publishResyncRequired({
          matchId,
          reason
        });
      }

      try {
        return {
          body: chainSnapshotService.getSnapshot({
            actor,
            matchId,
            participantId
          }),
          status: 200
        };
      } catch (error) {
        if (requestContext === 'resync') {
          chainRealtimeService.publishResyncFailed({
            error: error instanceof Error ? error.message : String(error),
            matchId
          });
        }
        throw error;
      }
    }
  };
}
