/* Purpose: Normalize lobby data into a UC-05 join-ready view shared across private and random flows. */

/**
 * Create a join-ready lobby view.
 * @param {{
 *   lobbyId: string,
 *   participantIds: string[],
 *   settings: Record<string, unknown>,
 *   status: string
 * }} options
 */
export function createJoinLobby({
  lobbyId,
  participantIds,
  settings,
  status
}) {
  return {
    lobbyId,
    participantIds: [...participantIds],
    settings: structuredClone(settings),
    status
  };
}
