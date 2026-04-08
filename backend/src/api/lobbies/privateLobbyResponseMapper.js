/* Purpose: Map private-lobby records into stable HTTP responses for UC-17 handlers. */
import { LOBBY_LIMITS } from '../../config/lobby.js';

function toParticipantResponse(participant) {
  return {
    joinedAt: participant.joinedAt,
    participantId: participant.participantId,
    playerLabel: participant.playerLabel,
    removedAt: participant.removedAt,
    role: participant.role
  };
}

function getActiveParticipants(lobby) {
  return lobby.participants
    .filter((participant) => !participant.removedAt)
    .map(toParticipantResponse);
}

/**
 * Return the create-lobby response payload.
 * @param {ReturnType<import('../../services/lobbyRepository.js').createLobbyRepository>['getLobby']} lobby
 */
export function toPrivateLobbyCreatedResponse(lobby) {
  return {
    graceWindowSeconds: LOBBY_LIMITS.graceWindowSeconds,
    hostParticipantId: lobby.hostParticipantId,
    idempotencyWindowSeconds: LOBBY_LIMITS.idempotencyWindowSeconds,
    inviteCode: lobby.inviteCode,
    inviteExpiresAt: lobby.inviteExpiresAt,
    inviteLink: lobby.inviteLink,
    lobbyId: lobby.lobbyId,
    matchStartedAt: lobby.matchStartedAt,
    participants: getActiveParticipants(lobby),
    settings: lobby.settings,
    status: lobby.status,
    visibility: lobby.visibility
  };
}

/**
 * Return the state-poll response payload.
 * @param {ReturnType<import('../../services/lobbyRepository.js').createLobbyRepository>['getLobby']} lobby
 */
export function toPrivateLobbyStateResponse(lobby) {
  return toPrivateLobbyCreatedResponse(lobby);
}

/**
 * Return the invite-regenerated response payload.
 * @param {ReturnType<import('../../services/lobbyRepository.js').createLobbyRepository>['getLobby']} lobby
 */
export function toPrivateLobbyInviteResponse(lobby) {
  return {
    invalidatedPrevious: true,
    inviteCode: lobby.inviteCode,
    inviteExpiresAt: lobby.inviteExpiresAt,
    inviteLink: lobby.inviteLink,
    lobbyId: lobby.lobbyId
  };
}

/**
 * Return the connect-lobby response payload.
 * @param {ReturnType<import('../../services/lobbyRepository.js').createLobbyRepository>['getLobby']} lobby
 */
export function toPrivateLobbyConnectResponse(lobby) {
  return {
    connectedAt: lobby.connectedAt,
    hostParticipantId: lobby.hostParticipantId,
    lobbyId: lobby.lobbyId,
    matchStartedAt: lobby.matchStartedAt,
    participants: getActiveParticipants(lobby),
    recoverable: true,
    status: lobby.status
  };
}

/**
 * Return the invite-join response payload.
 * @param {ReturnType<import('../../services/lobbyRepository.js').createLobbyRepository>['getLobby']} lobby
 * @param {{ participantId: string }} options
 */
export function toPrivateLobbyJoinResponse(lobby, { participantId }) {
  return {
    connectedAt: lobby.connectedAt,
    hostParticipantId: lobby.hostParticipantId,
    inviteCode: lobby.inviteCode,
    lobbyId: lobby.lobbyId,
    matchStartedAt: lobby.matchStartedAt,
    participantId,
    participants: getActiveParticipants(lobby),
    settings: lobby.settings,
    status: lobby.status,
    visibility: lobby.visibility
  };
}
