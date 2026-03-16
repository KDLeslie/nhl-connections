/* Purpose: Register the UC-18 public-lobby join endpoint with auth, idempotency, and rate limiting. */
import express from 'express';

/**
 * Create the public-lobby router.
 * @param {{
 *   idempotencyKeyMiddleware: ReturnType<import('./middleware/idempotencyKey.js').createIdempotencyKeyMiddleware>,
 *   publicLobbyCreateService: ReturnType<import('../services/publicLobbyCreateService.js').createPublicLobbyCreateService>,
 *   joinAttemptService: ReturnType<import('../services/joinAttemptService.js').createJoinAttemptService>,
 *   publicLobbyLeaveService: ReturnType<import('../services/publicLobbyLeaveService.js').createPublicLobbyLeaveService>,
 *   publicLobbyStateService: ReturnType<import('../services/publicLobbyStateService.js').createPublicLobbyStateService>,
 *   lobbyRateLimitMiddleware: ReturnType<import('./middleware/lobbyRateLimit.js').createLobbyRateLimitMiddleware>,
 *   publicLobbyAuthGuard: ReturnType<import('./middleware/publicLobbyAuth.js').createPublicLobbyAuthGuard>
 * }} options
 */
export function createPublicLobbyRouter({
  idempotencyKeyMiddleware,
  publicLobbyCreateService,
  joinAttemptService,
  publicLobbyLeaveService,
  publicLobbyStateService,
  lobbyRateLimitMiddleware,
  publicLobbyAuthGuard
}) {
  const router = express.Router();
  const requireJoinAccess = publicLobbyAuthGuard.requireJoinAccess();
  const rateLimit = lobbyRateLimitMiddleware.limitBySession();

  router.post(
    '/lobbies/public',
    requireJoinAccess,
    idempotencyKeyMiddleware.attach(),
    rateLimit,
    (request, response, next) => {
      try {
        const result = publicLobbyCreateService.createPublicLobby({
          idempotencyKey: request.idempotencyKey,
          player: request.publicLobbyPlayer,
          preferences: request.body?.preferences
        });

        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/lobbies/public/join',
    requireJoinAccess,
    idempotencyKeyMiddleware.attach(),
    rateLimit,
    (request, response, next) => {
      try {
        const result = joinAttemptService.joinPublicLobby({
          idempotencyKey: request.idempotencyKey,
          player: request.publicLobbyPlayer,
          preferences: request.body?.preferences
        });

        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    '/lobbies/public/:lobbyId/state',
    requireJoinAccess,
    (request, response, next) => {
      try {
        const result = publicLobbyStateService.getLobbyState({
          lobbyId: request.params.lobbyId,
          participantId: request.query.participantId,
          player: request.publicLobbyPlayer
        });

        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete(
    '/lobbies/public/:lobbyId/participants/:participantId',
    requireJoinAccess,
    (request, response, next) => {
      try {
        publicLobbyLeaveService.leavePublicLobby({
          lobbyId: request.params.lobbyId,
          participantId: request.params.participantId,
          player: request.publicLobbyPlayer
        });

        response.status(204).end();
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
