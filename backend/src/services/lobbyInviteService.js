/* Purpose: Handle UC-17 invite regeneration, invalidation, and host-only access checks. */
import { createInviteCredentialRecord } from '../models/lobby.js';
import { LOBBY_ERROR_CODES } from '../types/lobby.js';

/**
 * Create the private-lobby invite service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   inviteCodeService: ReturnType<import('./inviteCodeService.js').createInviteCodeService>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createLobbyInviteService({
  clock,
  errorCatalog,
  inviteCodeService,
  lobbyEventsPublisher,
  lobbyRepository
}) {
  function getAuthorizedLobby(lobbyId, sessionAccountId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    if (lobby.hostAccountId !== sessionAccountId) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FORBIDDEN);
    }

    if (lobby.matchStartedAt) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.PARTICIPANT_REMOVAL_FORBIDDEN, {
        message: 'Invite regeneration is only available before the match starts.'
      });
    }

    return lobby;
  }

  return {
    regenerateInvite({ lobbyId, sessionAccountId }) {
      const lobby = getAuthorizedLobby(lobbyId, sessionAccountId);
      const previousInvite = lobby.inviteCredentials.find(
        (credential) => credential.inviteCode === lobby.inviteCode
      );
      const invalidatedInvite = inviteCodeService.invalidateInvite(previousInvite, {
        regeneratedAt: clock.now().toISOString(),
        regeneratedByParticipantId: lobby.hostParticipantId
      });
      const replacementInvite = createInviteCredentialRecord(
        inviteCodeService.createInviteCredential({
          lobbyId
        })
      );

      const updatedLobby = lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        inviteCode: replacementInvite.inviteCode,
        inviteCredentials: currentLobby.inviteCredentials
          .map((credential) =>
            credential.inviteCode === previousInvite.inviteCode ? invalidatedInvite : credential
          )
          .concat(replacementInvite),
        inviteExpiresAt: replacementInvite.expiresAt,
        inviteLink: replacementInvite.inviteLink
      }));

      lobbyEventsPublisher.publish({
        eventType: 'lobby.invite_regenerated',
        lobbyId,
        payload: {
          invalidatedPrevious: true,
          inviteCode: replacementInvite.inviteCode,
          lobbyId
        }
      });

      return updatedLobby;
    }
  };
}
