/* Purpose: Register UC-17 private-lobby endpoints with auth, idempotency, and rate limiting. */
import express from 'express';
import { ROLES } from '../../security/roles.js';
import { createPrivateLobbyConnectHandler } from './privateLobbyConnect.js';
import { createPrivateLobbyCreateHandler } from './privateLobbyCreate.js';
import { createPrivateLobbyInviteRegenerateHandler } from './privateLobbyInviteRegenerate.js';
import { createPrivateLobbyRemoveParticipantHandler } from './privateLobbyRemoveParticipant.js';

/**
 * Create the router for UC-17 private-lobby endpoints.
 * @param {{
 *   idempotencyKeyMiddleware: ReturnType<import('../middleware/idempotencyKey.js').createIdempotencyKeyMiddleware>,
 *   lobbyConnectService: ReturnType<import('../../services/lobbyConnectService.js').createLobbyConnectService>,
 *   lobbyCreateService: ReturnType<import('../../services/lobbyCreateService.js').createLobbyCreateService>,
 *   lobbyInviteService: ReturnType<import('../../services/lobbyInviteService.js').createLobbyInviteService>,
 *   lobbyParticipantService: ReturnType<import('../../services/lobbyParticipantService.js').createLobbyParticipantService>,
 *   lobbyRateLimitMiddleware: ReturnType<import('../middleware/lobbyRateLimit.js').createLobbyRateLimitMiddleware>,
 *   requireRole: ReturnType<import('../middleware/requireRole.js').createRequireRole>
 * }} options
 */
export function createPrivateLobbyRouter({
  idempotencyKeyMiddleware,
  lobbyConnectService,
  lobbyCreateService,
  lobbyInviteService,
  lobbyParticipantService,
  lobbyRateLimitMiddleware,
  requireRole
}) {
  const router = express.Router();
  const requireRegisteredHost = requireRole.requireRole(ROLES.REGISTERED_USER);
  const rateLimit = lobbyRateLimitMiddleware.limitBySession();
  const createHandler = createPrivateLobbyCreateHandler({
    lobbyCreateService
  });
  const regenerateHandler = createPrivateLobbyInviteRegenerateHandler({
    lobbyInviteService
  });
  const removeParticipantHandler = createPrivateLobbyRemoveParticipantHandler({
    lobbyParticipantService
  });
  const connectHandler = createPrivateLobbyConnectHandler({
    lobbyConnectService
  });

  router.post(
    '/lobbies/private',
    requireRegisteredHost,
    idempotencyKeyMiddleware.attach(),
    rateLimit,
    createHandler
  );
  router.post(
    '/lobbies/private/:lobbyId/invite/regenerate',
    requireRegisteredHost,
    rateLimit,
    regenerateHandler
  );
  router.delete(
    '/lobbies/private/:lobbyId/participants/:participantId',
    requireRegisteredHost,
    rateLimit,
    removeParticipantHandler
  );
  router.post(
    '/lobbies/private/:lobbyId/connect',
    requireRegisteredHost,
    rateLimit,
    connectHandler
  );

  return router;
}
