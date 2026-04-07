/* Purpose: Resolve authenticated lobby participants for UC-23 chat history and send routes. */
import { GUEST_SESSION_STATUS } from '../models/guest/guestSessionModel.js';
import { ROLES } from '../security/roles.js';
import { createChatError } from '../api/errors/chatErrorResponse.js';
import { resolveRegisteredPlayerDisplayName } from '../services/registeredPlayerDisplayName.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function participantMatchesPlayer(participant, player) {
  return (
    participant.playerId === player.playerId ||
    (player.accountId && participant.accountId === player.accountId)
  );
}

/**
 * Create the lobby-participant chat guard.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null },
 *   lobbyRepository: ReturnType<import('../services/lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createRequireLobbyParticipant({
  authenticatedSessionModel,
  guestSessionModel,
  playerAccountModel = {
    findById() {
      return null;
    }
  },
  lobbyRepository
}) {
  function resolveRegisteredPlayer(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw createChatError('CHAT_UNAUTHENTICATED');
    }

    if (![ROLES.ADMIN, ROLES.REGISTERED_USER].includes(session.role)) {
      throw createChatError('CHAT_UNAUTHENTICATED');
    }

    return {
      accountId: session.accountId,
      displayName: resolveRegisteredPlayerDisplayName({
        accountId: session.accountId,
        fallback: 'Registered player',
        playerAccountModel
      }),
      playerId: `account:${session.accountId}`,
      role: session.role,
      sessionId
    };
  }

  function resolveGuestPlayer(request) {
    const playerRole = readHeader(request, 'x-player-role');
    const guestSessionId = readHeader(request, 'x-guest-session-id');
    if (playerRole !== ROLES.GUEST_USER && !guestSessionId) {
      return null;
    }

    const session = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw createChatError('CHAT_UNAUTHENTICATED');
    }

    return {
      displayName:
        session.playerState?.displayAlias ??
        `Guest-${guestSessionId.slice(-6)}`,
      guestSessionId,
      playerId: `guest:${guestSessionId}`,
      role: ROLES.GUEST_USER
    };
  }

  return {
    requireLobbyParticipant() {
      return (request, _response, next) => {
        try {
          const player =
            resolveRegisteredPlayer(request) ??
            resolveGuestPlayer(request) ??
            (() => {
              throw createChatError('CHAT_UNAUTHENTICATED');
            })();
          const lobby = lobbyRepository.getLobby(request.params.lobbyId);
          if (!lobby) {
            throw createChatError('CHAT_NOT_FOUND');
          }

          const participant = lobby.participants.find(
            (entry) => !entry.removedAt && participantMatchesPlayer(entry, player)
          );
          if (!participant) {
            throw createChatError('CHAT_NOT_FOUND');
          }

          request.lobbyChatContext = {
            lobby,
            participant,
            player
          };
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
