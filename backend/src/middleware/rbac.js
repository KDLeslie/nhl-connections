/* Purpose: Enforce UC-20 spectate-invite authorization rules on active matches. */
import {
  createSpectateInviteError,
  SPECTATE_INVITE_ERROR_CODES
} from '../api/errors/spectateInviteErrors.js';

export const SPECTATE_INVITE_PERMISSION = 'spectate_invite';

/**
 * Create the spectate invite RBAC guard.
 * @param {{
 *   matchRuntimeService: {
 *     getMatch: (matchId: string) => Record<string, unknown> | null
 *   }
 * }} options
 */
export function createRbacGuard({ matchRuntimeService }) {
  function getMatchOrThrow(matchId) {
    const match = matchRuntimeService.getMatch(matchId);
    if (!match) {
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.MATCH_NOT_FOUND);
    }

    return match;
  }

  return {
    assertCanInviteToSpectate({ matchId, sessionAccountId }) {
      const match = getMatchOrThrow(matchId);
      const participant =
        (match.participants ?? []).find(
          (candidate) => candidate.accountId === sessionAccountId
        ) ?? null;

      if (!participant) {
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.FORBIDDEN);
      }

      if (match.status !== 'active') {
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED);
      }

      if (match.spectatorModeEnabled === false) {
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.FORBIDDEN, {
          message: 'Spectate invites are disabled for this match.'
        });
      }

      return {
        match: structuredClone(match),
        participant: structuredClone(participant),
        permission: SPECTATE_INVITE_PERMISSION
      };
    }
  };
}
