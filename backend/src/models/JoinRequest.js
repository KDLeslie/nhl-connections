/* Purpose: Normalize and represent one UC-05 match-join request. */

export const JOIN_MATCH_TYPES = Object.freeze({
  PRIVATE: 'private',
  RANDOM: 'random'
});

/**
 * Create a normalized join request record.
 * @param {{
 *   clientSessionId?: string | null,
 *   lobbyCode?: string | null,
 *   matchType: 'random' | 'private'
 * }} options
 */
export function createJoinRequest({
  clientSessionId = null,
  lobbyCode = null,
  matchType
}) {
  return {
    clientSessionId,
    lobbyCode,
    matchType
  };
}
