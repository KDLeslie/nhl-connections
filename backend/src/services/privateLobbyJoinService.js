/* Purpose: Resolve invite-link private-lobby joins for guest and registered players. */
import { randomUUID } from 'node:crypto';
import { createLobbyParticipant } from '../models/lobby.js';
import { INVITE_CREDENTIAL_STATUS, LOBBY_ERROR_CODES } from '../types/lobby.js';

function listActiveParticipants(lobby) {
  return lobby.participants.filter((participant) => !participant.removedAt);
}

function stablePlayerId(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

/**
 * Create the private-lobby join-by-invite service.
 * @param {{
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   inviteCodeService: ReturnType<import('./inviteCodeService.js').createInviteCodeService>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   prematchPowerupLoadoutService?: ReturnType<import('./matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService> | null
 * }} options
 */
export function createPrivateLobbyJoinService({
  clock = { now: () => new Date() },
  errorCatalog,
  inviteCodeService,
  lobbyConnectionService,
  lobbyRepository,
  prematchPowerupLoadoutService = null
}) {
  function normalizeInviteCode(inviteCode) {
    if (typeof inviteCode !== 'string') {
      return null;
    }

    const normalizedInviteCode = inviteCode.trim().toUpperCase();
    return normalizedInviteCode.length > 0 ? normalizedInviteCode : null;
  }

  function findActiveParticipant(lobby, player) {
    const playerId = stablePlayerId(player);

    return (
      listActiveParticipants(lobby).find(
        (participant) =>
          participant.playerId === playerId ||
          (player.role === 'registered_user' && participant.accountId === player.accountId)
      ) ?? null
    );
  }

  function assertJoinableInvite(inviteCode) {
    const normalizedInviteCode = normalizeInviteCode(inviteCode);
    if (!normalizedInviteCode) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_INVITE_CODE);
    }

    const inviteCredential = lobbyRepository.findInviteCredential(normalizedInviteCode);
    if (!inviteCredential) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.INVITE_NOT_FOUND);
    }

    if (
      inviteCredential.status !== INVITE_CREDENTIAL_STATUS.ACTIVE ||
      inviteCodeService.isExpired(inviteCredential)
    ) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.INVITE_EXPIRED, {
        message:
          inviteCredential.status === INVITE_CREDENTIAL_STATUS.INVALIDATED
            ? 'This invite code is no longer valid. Ask the host for the latest invite link.'
            : undefined
      });
    }

    return inviteCredential;
  }

  return {
    joinLobby({ inviteCode, player }) {
      const inviteCredential = assertJoinableInvite(inviteCode);
      const lobby = lobbyRepository.getLobby(inviteCredential.lobbyId);
      if (!lobby) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      lobbyConnectionService.assertLobbyIsRecoverable(lobby);

      const playerId = stablePlayerId(player);
      const existingParticipant = findActiveParticipant(lobby, player);
      if (existingParticipant) {
        prematchPowerupLoadoutService?.ensureSetupSession({
          matchId: lobby.lobbyId,
          participantId: existingParticipant.playerId,
          participantRole: player.role
        });
        return {
          lobby,
          participantId: existingParticipant.participantId
        };
      }

      if (lobby.matchStartedAt && !lobby.allowLateJoin) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LATE_JOIN_DENIED);
      }

      if (listActiveParticipants(lobby).length >= lobby.settings.maxPlayers) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FULL);
      }

      const participant = createLobbyParticipant({
        accountId: player.role === 'registered_user' ? player.accountId : null,
        joinedAt: clock.now().toISOString(),
        participantId: `participant-${lobby.lobbyId}-${randomUUID().slice(0, 8)}`,
        playerId,
        playerLabel: player.displayName,
        role: 'invited'
      });
      lobbyRepository.addParticipant({
        accountId: participant.accountId,
        joinedAt: participant.joinedAt,
        lobbyId: lobby.lobbyId,
        participantId: participant.participantId,
        playerId: participant.playerId,
        playerLabel: participant.playerLabel,
        role: participant.role
      });
      prematchPowerupLoadoutService?.ensureSetupSession({
        matchId: lobby.lobbyId,
        participantId: participant.playerId,
        participantRole: player.role
      });

      return {
        lobby: lobbyRepository.getLobby(lobby.lobbyId),
        participantId: participant.participantId
      };
    }
  };
}
