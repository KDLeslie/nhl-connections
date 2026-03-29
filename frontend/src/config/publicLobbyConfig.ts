/* Purpose: Centralize UC-18 public-lobby endpoints, defaults, and option labels for the frontend. */
import type { PublicLobbyMatchmakingPreferences, PublicLobbyNoLobbyOption } from '../types/publicLobby';

export const defaultPublicLobbyPreferences: PublicLobbyMatchmakingPreferences = {
  region: 'ca-central',
  settings: {
    maxPlayers: 10,
    ruleVariants: ['captains_pick'],
    timerRules: 'standard'
  }
};

export const publicLobbyOptionLabels: Record<PublicLobbyNoLobbyOption, string> = {
  continue_search: 'Continue Search',
  create_new_lobby: 'Create New Lobby',
  return_main_menu: 'Return to Main Menu'
};

export const PUBLIC_LOBBY_FRONTEND_CONFIG = Object.freeze({
  allowGuestContinuationOnAuthFailure: true,
  endpoints: {
    create: '/api/lobbies/public',
    join: '/api/lobbies/public/join',
    leave: '/api/lobbies/public/:lobbyId/participants/:participantId',
    state: '/api/lobbies/public/:lobbyId/state'
  },
  joinButtonLabel: 'Join Public Lobby',
  leaveButtonLabel: 'Leave Public Lobby',
  retryButtonLabel: 'Retry Matchmaking',
  stateRefreshIntervalMilliseconds: 1000
});
