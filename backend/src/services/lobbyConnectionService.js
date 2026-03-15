/* Purpose: Manage UC-17 host connection retries, grace windows, and deterministic lobby expiration. */
import { randomUUID } from 'node:crypto';
import { LOBBY_LIMITS } from '../config/lobby.js';
import {
  LOBBY_CONNECTION_ATTEMPT_STATUS,
  LOBBY_ERROR_CODES,
  LOBBY_STATUS
} from '../types/lobby.js';

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the private-lobby connection service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   testControls?: {
 *     initialLobbyConnectFailuresRemaining?: number,
 *     retryLobbyConnectFailuresRemaining?: number
 *   }
 * }} options
 */
export function createLobbyConnectionService({
  clock,
  errorCatalog,
  lobbyEventsPublisher,
  lobbyRepository,
  testControls = {}
}) {
  const attemptsByLobbyId = new Map();

  function recordAttempt(lobbyId, attempt) {
    const attempts = attemptsByLobbyId.get(lobbyId) ?? [];
    attempts.push(cloneValue(attempt));
    attemptsByLobbyId.set(lobbyId, attempts);
    return cloneValue(attempt);
  }

  function shouldFailAttempt(lobbyId) {
    const isRetry = (attemptsByLobbyId.get(lobbyId) ?? []).length > 0;
    const counterName = isRetry
      ? 'retryLobbyConnectFailuresRemaining'
      : 'initialLobbyConnectFailuresRemaining';

    if (Number(testControls[counterName] ?? 0) <= 0) {
      return false;
    }

    testControls[counterName] -= 1;
    return true;
  }

  function expireLobby(lobby) {
    return lobbyRepository.updateLobby(lobby.lobbyId, (currentLobby) => ({
      ...currentLobby,
      status: LOBBY_STATUS.EXPIRED
    }));
  }

  return {
    assertLobbyIsRecoverable(lobby) {
      if (!lobby) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      if (lobby.status === LOBBY_STATUS.EXPIRED) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_EXPIRED);
      }

      if (
        lobby.graceWindowExpiresAt &&
        new Date(lobby.graceWindowExpiresAt).getTime() <= clock.now().getTime()
      ) {
        expireLobby(lobby);
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_EXPIRED);
      }
    },
    connectHost({ lobby, sessionAccountId }) {
      this.assertLobbyIsRecoverable(lobby);

      if (lobby.hostAccountId !== sessionAccountId) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FORBIDDEN);
      }

      const attemptedAt = clock.now().toISOString();

      if (shouldFailAttempt(lobby.lobbyId)) {
        recordAttempt(lobby.lobbyId, {
          attemptId: randomUUID(),
          attemptedAt,
          errorReason: LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED,
          status: LOBBY_CONNECTION_ATTEMPT_STATUS.FAILED
        });
        lobbyEventsPublisher.publish({
          eventType: 'lobby.connection_failed',
          lobbyId: lobby.lobbyId,
          payload: {
            errorCode: LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED,
            hostParticipantId: lobby.hostParticipantId,
            lobbyId: lobby.lobbyId,
            retryable: true
          }
        });

        throw errorCatalog.create(LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED, {
          details: {
            hostParticipantId: lobby.hostParticipantId,
            lobbyId: lobby.lobbyId
          }
        });
      }

      recordAttempt(lobby.lobbyId, {
        attemptId: randomUUID(),
        attemptedAt,
        errorReason: null,
        status: LOBBY_CONNECTION_ATTEMPT_STATUS.CONNECTED
      });

      return lobbyRepository.updateLobby(lobby.lobbyId, (currentLobby) => ({
        ...currentLobby,
        connectedAt: attemptedAt,
        graceWindowExpiresAt: null,
        graceWindowStartedAt: null,
        status: LOBBY_STATUS.ACTIVE
      }));
    },
    listAttempts(lobbyId) {
      return (attemptsByLobbyId.get(lobbyId) ?? []).map(cloneValue);
    },
    markHostDisconnected({ lobbyId }) {
      const startedAt = clock.now();
      const expiresAt = new Date(
        startedAt.getTime() + (LOBBY_LIMITS.graceWindowSeconds * 1000)
      );

      return lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        graceWindowExpiresAt: expiresAt.toISOString(),
        graceWindowStartedAt: startedAt.toISOString(),
        status: LOBBY_STATUS.PENDING
      }));
    }
  };
}
