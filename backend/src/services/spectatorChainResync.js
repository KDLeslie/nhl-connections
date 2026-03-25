/* Purpose: Publish spectator-chain snapshot, restricted, error, and resync-required realtime events. */

function errorPayloadFrom(error, matchId) {
  const status = typeof error?.status === 'number' ? error.status : 500;
  return {
    errorCode:
      typeof error?.errorCode === 'string' && error.errorCode.trim().length > 0
        ? error.errorCode
        : 'spectator_chain_unavailable',
    matchId,
    message:
      typeof error?.message === 'string' && error.message.trim().length > 0
        ? error.message
        : 'The spectator chain is temporarily unavailable.',
    retryAfterSeconds:
      typeof error?.retryAfterSeconds === 'number' ? error.retryAfterSeconds : undefined,
    retryable:
      typeof error?.retryable === 'boolean' ? error.retryable : status >= 500
  };
}

/**
 * Create spectator-chain resync orchestration helpers.
 * @param {{
 *   clock: { now: () => Date },
 *   spectatorChainMetrics: ReturnType<import('./spectatorChainMetrics.js').createSpectatorChainMetrics>,
 *   spectatorChainSnapshotService: ReturnType<import('./spectatorChainSnapshot.js').createSpectatorChainSnapshotService>,
 *   spectatorChainWs: ReturnType<import('../realtime/spectatorChainWs.js').createSpectatorChainWs>
 * }} options
 */
export function createSpectatorChainResyncService({
  clock,
  spectatorChainMetrics,
  spectatorChainSnapshotService,
  spectatorChainWs
}) {
  return {
    publishSnapshot({ correlationId = null, matchId }) {
      const startedAt = clock.now().getTime();

      try {
        const snapshot = spectatorChainSnapshotService.getSnapshot({
          matchId
        });
        const durationMs = clock.now().getTime() - startedAt;
        spectatorChainMetrics.recordLoadDuration({
          durationMs,
          matchId,
          visibilityStatus: snapshot.visibilityStatus
        });

        if (snapshot.visibilityStatus === 'restricted_live') {
          return spectatorChainWs.publishChainRestricted({
            matchId,
            payload: {
              matchId,
              message: snapshot.message,
              visibilityStatus: snapshot.visibilityStatus
            }
          });
        }

        return spectatorChainWs.publishChainSnapshot({
          matchId,
          payload: {
            ...snapshot,
            ...(correlationId
              ? {
                  correlationId
                }
              : {})
          }
        });
      } catch (error) {
        const payload = errorPayloadFrom(error, matchId);
        spectatorChainWs.publishChainError({
          matchId,
          payload
        });
        spectatorChainMetrics.recordLoadDuration({
          durationMs: clock.now().getTime() - startedAt,
          matchId,
          visibilityStatus: 'error'
        });
        throw error;
      }
    },
    requestAuthoritativeResync({ correlationId = null, matchId, reason }) {
      const startedAt = clock.now().getTime();
      const snapshot = spectatorChainSnapshotService.getSnapshot({
        matchId
      });

      spectatorChainWs.publishResyncRequired({
        matchId,
        payload: {
          matchId,
          reason,
          snapshotVersion: snapshot.snapshotVersion
        }
      });

      const snapshotEvent = this.publishSnapshot({
        correlationId,
        matchId
      });
      spectatorChainMetrics.recordResyncDuration({
        durationMs: clock.now().getTime() - startedAt,
        matchId,
        reason
      });

      return snapshotEvent;
    }
  };
}

