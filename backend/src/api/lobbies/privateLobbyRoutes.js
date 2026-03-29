/* Purpose: Register UC-17 private-lobby endpoints with auth, idempotency, and rate limiting. */
import express from 'express';
import { ROLES } from '../../security/roles.js';
import { createPrivateLobbyConnectHandler } from './privateLobbyConnect.js';
import { createPrivateLobbyCloseHandler } from './privateLobbyClose.js';
import { createPrivateLobbyCreateHandler } from './privateLobbyCreate.js';
import { createPrivateLobbyInviteRegenerateHandler } from './privateLobbyInviteRegenerate.js';
import { createPrivateLobbyJoinHandler } from './privateLobbyJoin.js';
import { createPrivateLobbyRematchHandler } from './privateLobbyRematch.js';
import { createPrivateLobbyPowerupLoadoutHandler } from './privateLobbyPowerupLoadout.js';
import { createPrivateLobbyRemoveParticipantHandler } from './privateLobbyRemoveParticipant.js';
import { createPrivateLobbyStartMatchHandler } from './privateLobbyStartMatch.js';
import { createPrivateLobbyStateHandler } from './privateLobbyState.js';

/**
 * Create the router for UC-17 private-lobby endpoints.
 * @param {{
 *   idempotencyKeyMiddleware: ReturnType<import('../middleware/idempotencyKey.js').createIdempotencyKeyMiddleware>,
 *   lobbyConnectService: ReturnType<import('../../services/lobbyConnectService.js').createLobbyConnectService>,
 *   lobbyCreateService: ReturnType<import('../../services/lobbyCreateService.js').createLobbyCreateService>,
 *   lobbyInviteService: ReturnType<import('../../services/lobbyInviteService.js').createLobbyInviteService>,
 *   privateLobbyLifecycleService: ReturnType<import('../../services/privateLobbyLifecycleService.js').createPrivateLobbyLifecycleService>,
 *   privateLobbyAccessGuard: ReturnType<import('../middleware/privateLobbyAccess.js').createPrivateLobbyAccessGuard>,
 *   privateLobbyJoinService: ReturnType<import('../../services/privateLobbyJoinService.js').createPrivateLobbyJoinService>,
 *   privateLobbyRematchService: ReturnType<import('../../services/privateLobbyRematchService.js').createPrivateLobbyRematchService>,
 *   privateLobbyPowerupLoadoutService: ReturnType<import('../../services/privateLobbyPowerupLoadoutService.js').createPrivateLobbyPowerupLoadoutService>,
 *   privateLobbyStartService: ReturnType<import('../../services/privateLobbyStartService.js').createPrivateLobbyStartService>,
 *   privateLobbyStateService: ReturnType<import('../../services/privateLobbyStateService.js').createPrivateLobbyStateService>,
 *   lobbyRateLimitMiddleware: ReturnType<import('../middleware/lobbyRateLimit.js').createLobbyRateLimitMiddleware>,
 *   requireRole: ReturnType<import('../middleware/requireRole.js').createRequireRole>
 * }} options
 */
export function createPrivateLobbyRouter({
  idempotencyKeyMiddleware,
  lobbyConnectService,
  lobbyCreateService,
  lobbyInviteService,
  privateLobbyLifecycleService,
  privateLobbyAccessGuard,
  privateLobbyJoinService,
  privateLobbyRematchService,
  privateLobbyPowerupLoadoutService,
  privateLobbyStartService,
  privateLobbyStateService,
  lobbyRateLimitMiddleware,
  requireRole
}) {
  const router = express.Router();
  const requireRegisteredHost = requireRole.requireRole(ROLES.REGISTERED_USER);
  const requireJoinAccess = privateLobbyAccessGuard.requireJoinAccess();
  const mutationRateLimit = lobbyRateLimitMiddleware.limitBySession();
  const createHandler = createPrivateLobbyCreateHandler({
    lobbyCreateService
  });
  const regenerateHandler = createPrivateLobbyInviteRegenerateHandler({
    lobbyInviteService
  });
  const removeParticipantHandler = createPrivateLobbyRemoveParticipantHandler({
    privateLobbyLifecycleService
  });
  const closeHandler = createPrivateLobbyCloseHandler({
    privateLobbyLifecycleService
  });
  const joinHandler = createPrivateLobbyJoinHandler({
    privateLobbyJoinService
  });
  const stateHandler = createPrivateLobbyStateHandler({
    privateLobbyStateService
  });
  const rematchHandler = createPrivateLobbyRematchHandler({
    privateLobbyRematchService
  });
  const powerupLoadoutHandler = createPrivateLobbyPowerupLoadoutHandler({
    privateLobbyPowerupLoadoutService
  });
  const startMatchHandler = createPrivateLobbyStartMatchHandler({
    privateLobbyStartService
  });
  const connectHandler = createPrivateLobbyConnectHandler({
    lobbyConnectService
  });

  router.post(
    '/lobbies/private/join',
    requireJoinAccess,
    mutationRateLimit,
    joinHandler
  );
  router.post(
    '/lobbies/private',
    requireRegisteredHost,
    idempotencyKeyMiddleware.attach(),
    mutationRateLimit,
    createHandler
  );
  router.get(
    '/lobbies/private/:lobbyId/state',
    requireJoinAccess,
    stateHandler
  );
  router.get(
    '/lobbies/private/:lobbyId/powerups/loadout',
    requireJoinAccess,
    powerupLoadoutHandler.get
  );
  router.put(
    '/lobbies/private/:lobbyId/powerups/loadout',
    requireJoinAccess,
    powerupLoadoutHandler.put
  );
  router.post(
    '/lobbies/private/:lobbyId/invite/regenerate',
    requireRegisteredHost,
    mutationRateLimit,
    regenerateHandler
  );
  router.delete(
    '/lobbies/private/:lobbyId',
    requireRegisteredHost,
    closeHandler
  );
  router.delete(
    '/lobbies/private/:lobbyId/participants/:participantId',
    requireJoinAccess,
    removeParticipantHandler
  );
  router.post(
    '/lobbies/private/:lobbyId/rematch',
    requireJoinAccess,
    mutationRateLimit,
    rematchHandler
  );
  router.post(
    '/lobbies/private/:lobbyId/start-match',
    requireRegisteredHost,
    mutationRateLimit,
    startMatchHandler
  );
  router.post(
    '/lobbies/private/:lobbyId/connect',
    requireRegisteredHost,
    mutationRateLimit,
    connectHandler
  );

  return router;
}
