/* Purpose: Expose UC-10 timeout resolution and timer resync endpoints under the match API namespace. */
import express from 'express';
import { ApiError } from './error-handler.js';

function normalizeOptionalTurnId(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create timeout routes mounted under `/api/matches`.
 * @param {{
 *   timeoutAuthz: ReturnType<import('../middleware/timeoutAuthz.js').createTimeoutAuthz>,
 *   timeoutRealtimeService: ReturnType<import('../services/timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
 *   timeoutResolutionService: ReturnType<import('../services/timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   timerResyncService: ReturnType<import('../services/timer/timerResyncService.js').createTimerResyncService>
 * }} options
 */
export function createTimeoutRoutes({
  timeoutAuthz,
  timeoutRealtimeService,
  timeoutResolutionService,
  timerResyncService
}) {
  const router = express.Router();

  router.post(
    '/:matchId/timeout',
    timeoutAuthz.requireResolutionPermission(),
    (request, response, next) => {
      try {
        const turnId = normalizeOptionalTurnId(request.body?.turnId);
        const resolution = timeoutResolutionService.resolveTimeout({
          matchId: request.params.matchId,
          turnId
        });

        if (!resolution.wasDuplicate) {
          timeoutRealtimeService.publishResolved(resolution.timeoutResult);
        }
        response.status(200).json({
          ...resolution.timeoutResult,
          idempotencyKey: resolution.idempotencyKey,
          wasDuplicate: resolution.wasDuplicate
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    '/:matchId/timeout',
    timeoutAuthz.requireVisibility(),
    (request, response, next) => {
      try {
        const turnId = normalizeOptionalTurnId(request.query.turnId);
        const timeoutResult = turnId
          ? timeoutResolutionService.getForMatchTurn({
              matchId: request.params.matchId,
              turnId
            })
          : timeoutResolutionService.getForMatch({
              matchId: request.params.matchId
            });

        if (!timeoutResult) {
          throw new ApiError({
            errorCode: 'timeout_result_not_found',
            message: 'No timeout result is available for this match context.',
            status: 404
          });
        }

        response.status(200).json(timeoutResult);
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    '/:matchId/timeout/resync',
    timeoutAuthz.requireVisibility(),
    (request, response, next) => {
      try {
        const turnId = normalizeOptionalTurnId(request.query.turnId);
        const snapshot = timerResyncService.createResyncSnapshot({
          matchId: request.params.matchId,
          turnId
        });

        if (!snapshot) {
          throw new ApiError({
            errorCode: 'match_not_found',
            message: `No active match exists for ${request.params.matchId}.`,
            status: 404
          });
        }

        response.status(200).json(snapshot);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
