/* Purpose: Simulate server-authoritative guest gameplay start, cleanup, and deterministic disconnect behavior. */
import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';

/**
 * Create the runtime guest gameplay-integrity service.
 * @param {{
 *   clock: { now: () => Date },
 *   testControls?: {
 *     initialGameStartFailuresRemaining?: number,
 *     retryGameStartFailuresRemaining?: number
 *   }
 * }} options
 */
export function createGuestRealtimeIntegrityService({ clock, testControls = {} }) {
  const gameSessions = new Map();
  const integrityLog = [];

  /**
   * Return true when the current start attempt should fail.
   * @param {boolean} isRetry
   */
  function shouldFail(isRetry) {
    const counterName = isRetry
      ? 'retryGameStartFailuresRemaining'
      : 'initialGameStartFailuresRemaining';

    if (Number(testControls[counterName] ?? 0) <= 0) {
      return false;
    }

    testControls[counterName] -= 1;
    return true;
  }

  return {
    /**
     * Clean up any partial runtime game state created before a start failure surfaced.
     * @param {{ guestSessionId: string, partialGameSessionId?: string }} options
     */
    cleanupPartialGameSession({ guestSessionId, partialGameSessionId }) {
      if (!partialGameSessionId || !gameSessions.has(partialGameSessionId)) {
        integrityLog.push({
          guestSessionId,
          status: 'cleanup_noop',
          timestamp: clock.now().toISOString()
        });
        return null;
      }

      const cleanedSession = {
        ...gameSessions.get(partialGameSessionId),
        endedAt: clock.now().toISOString(),
        status: 'ended'
      };
      gameSessions.set(partialGameSessionId, cleanedSession);
      integrityLog.push({
        gameSessionId: partialGameSessionId,
        guestSessionId,
        status: 'cleaned_partial_start',
        timestamp: clock.now().toISOString()
      });

      return structuredClone(cleanedSession);
    },
    /**
     * End an active game session when the guest leaves gameplay.
     * @param {string | null} gameSessionId
     */
    endGameSession(gameSessionId) {
      if (!gameSessionId || !gameSessions.has(gameSessionId)) {
        return null;
      }

      const endedSession = {
        ...gameSessions.get(gameSessionId),
        endedAt: clock.now().toISOString(),
        status: 'ended'
      };
      gameSessions.set(gameSessionId, endedSession);
      integrityLog.push({
        gameSessionId,
        guestSessionId: endedSession.guestSessionId,
        status: 'guest_exit',
        timestamp: clock.now().toISOString()
      });

      return structuredClone(endedSession);
    },
    listGameSessions() {
      return [...gameSessions.values()].map((session) => structuredClone(session));
    },
    listIntegrityLog() {
      return integrityLog.map((event) => structuredClone(event));
    },
    /**
     * Start a server-authoritative guest game session or throw a documented failure.
     * @param {{ guestSessionId: string, isRetry?: boolean, mode: string }} options
     */
    startGameSession({ guestSessionId, isRetry = false, mode }) {
      const gameSessionId = `game_${randomUUID()}`;

      if (shouldFail(isRetry)) {
        gameSessions.set(gameSessionId, {
          disconnectPolicy: 'deterministic_resync',
          endedAt: null,
          gameSessionId,
          guestSessionId,
          mode,
          startFailureReason: isRetry ? 'retry_start_unavailable' : 'initial_start_unavailable',
          startedAt: null,
          status: 'failed_to_start',
          validationAuthority: 'server_authoritative'
        });

        const error = new ApiError({
          errorCode: isRetry ? 'GAME_START_FAILED' : 'GAME_START_FAILED_INITIAL',
          message: 'The guest game session could not be started.',
          retryable: false,
          status: 503
        });
        error.details = {
          partialGameSessionId: gameSessionId
        };

        throw error;
      }

      const gameSession = {
        disconnectPolicy: 'deterministic_resync',
        endedAt: null,
        gameSessionId,
        guestSessionId,
        mode,
        startFailureReason: null,
        startedAt: clock.now().toISOString(),
        status: 'active',
        validationAuthority: 'server_authoritative'
      };

      gameSessions.set(gameSessionId, gameSession);
      integrityLog.push({
        gameSessionId,
        guestSessionId,
        status: 'started',
        timestamp: clock.now().toISOString(),
        validationAuthority: 'server_authoritative'
      });

      return structuredClone(gameSession);
    }
  };
}
