/* Purpose: Block UC-20 spectators from using gameplay submission routes while preserving a clear error message. */
import {
  createSpectateInviteError,
  SPECTATE_INVITE_ERROR_CODES
} from '../../api/errors/spectateInviteErrors.js';

/**
 * Create the spectator-input guard for gameplay routes.
 * @param {{
 *   spectateInviteRepository?: {
 *     findActiveSpectatorSession: (options: { matchId: string, spectatorUserId: string }) => Record<string, unknown> | null
 *   }
 * }} options
 */
export function createSpectatorInputGuard({
  spectateInviteRepository = {
    findActiveSpectatorSession() {
      return null;
    }
  }
}) {
  return {
    assertNotSpectator({ actor, matchId }) {
      const spectatorUserId = actor?.accountId ?? actor?.guestSessionId ?? null;
      if (!spectatorUserId) {
        return null;
      }

      const spectatorSession = spectateInviteRepository.findActiveSpectatorSession({
        matchId,
        spectatorUserId
      });

      if (!spectatorSession) {
        return null;
      }

      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.SPECTATOR_INPUT_BLOCKED);
    }
  };
}
