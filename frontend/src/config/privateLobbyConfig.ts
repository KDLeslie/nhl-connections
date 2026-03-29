/* Purpose: Centralize private-lobby polling cadence and endpoint templates for host and invite flows. */

export const PRIVATE_LOBBY_FRONTEND_CONFIG = Object.freeze({
  endpoints: {
    close: '/api/lobbies/private/:lobbyId',
    connect: '/api/lobbies/private/:lobbyId/connect',
    create: '/api/lobbies/private',
    join: '/api/lobbies/private/join',
    leaveParticipant: '/api/lobbies/private/:lobbyId/participants/:participantId',
    rematch: '/api/lobbies/private/:lobbyId/rematch',
    loadout: '/api/lobbies/private/:lobbyId/powerups/loadout',
    regenerateInvite: '/api/lobbies/private/:lobbyId/invite/regenerate',
    startMatch: '/api/lobbies/private/:lobbyId/start-match',
    state: '/api/lobbies/private/:lobbyId/state'
  },
  stateRefreshIntervalMilliseconds: 2000
});
