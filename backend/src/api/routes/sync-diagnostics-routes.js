/* Purpose: Expose UC-42 synchronization diagnostics and incident feeds through match-scoped HTTP routes. */
import express from 'express';
import { PERSISTENT_DESYNC_THRESHOLD_MS } from '../../models/sync/sync-policy-profile.js';
import { ApiError } from '../error-handler.js';
import { ROLES } from '../../security/roles.js';

/**
 * Create one synchronization diagnostics router.
 * @param {{
 *   diagnosticsRepository: ReturnType<import('../../services/sync/sync-diagnostics-repository.js').createSyncDiagnosticsRepository>,
 *   syncAccessControl: ReturnType<import('../middleware/sync-access-control.js').createSyncAccessControl>
 * }} options
 */
export function createSyncDiagnosticsRoutes({
  diagnosticsRepository,
  syncAccessControl
}) {
  const router = express.Router();

  router.get(
    '/api/matches/:matchId/sync-diagnostics',
    syncAccessControl.requireDiagnosticsAccess(),
    (request, response) => {
      response.json(
        diagnosticsRepository.getSummary(request.params.matchId, PERSISTENT_DESYNC_THRESHOLD_MS)
      );
    }
  );

  router.get(
    '/api/matches/:matchId/sync-incidents',
    syncAccessControl.requireDiagnosticsAccess(),
    (request, response, next) => {
      if (request.syncActor?.role !== ROLES.ADMIN) {
        next(
          new ApiError({
            errorCode: 'sync_access_forbidden',
            message: 'Only admin sessions may review synchronization incidents.',
            status: 403
          })
        );
        return;
      }

      response.json({
        incidents: diagnosticsRepository.listIncidents({
          from: typeof request.query.from === 'string' ? request.query.from : undefined,
          matchId: request.params.matchId,
          playerId: typeof request.query.playerId === 'string' ? request.query.playerId : undefined,
          to: typeof request.query.to === 'string' ? request.query.to : undefined
        }),
        matchId: request.params.matchId
      });
    }
  );

  return router;
}
