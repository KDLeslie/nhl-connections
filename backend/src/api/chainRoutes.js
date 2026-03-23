/* Purpose: Expose authenticated match-participant routes for authoritative chain history snapshots. */
import express from 'express';

/**
 * Create chain-history routes under `/api/matches`.
 * @param {{
 *   chainResyncService: ReturnType<import('../services/chain/chainResyncService.js').createChainResyncService>,
 *   requireSession: ReturnType<import('./middleware/requireSession.js').createRequireSession>
 * }} options
 */
export function createChainRoutes({
  chainResyncService,
  requireSession
}) {
  const router = express.Router();

  router.get(
    '/:matchId/chain',
    requireSession.forChainHistoryRead(),
    (request, response, next) => {
      try {
        const result = chainResyncService.requestResync({
          actor: request.matchActor,
          matchId: request.params.matchId,
          participantId: request.matchParticipant?.participantId,
          reason:
            typeof request.query.reason === 'string' && request.query.reason.trim().length > 0
              ? request.query.reason
              : 'mismatch',
          requestContext:
            request.query.requestContext === 'resync'
              ? 'resync'
              : 'snapshot'
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
