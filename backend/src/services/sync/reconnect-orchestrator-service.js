/* Purpose: Coordinate UC-42 reconnect attempts, deadlines, and successful resync restoration. */
import { createParticipantConnectionSession } from '../../models/sync/participant-connection-session.js';
import { createReconnectAttemptRecord } from '../../models/sync/reconnect-attempt-record.js';
import { createConnectionPolicyService } from './connection-policy-service.js';

/**
 * Create one reconnect orchestrator.
 * @param {{
 *   clock?: { now: () => Date },
 *   connectionPolicyService?: ReturnType<import('./connection-policy-service.js').createConnectionPolicyService>,
 *   diagnosticsRepository?: ReturnType<import('./sync-diagnostics-repository.js').createSyncDiagnosticsRepository>,
 *   resyncSnapshotService?: ReturnType<import('./resync-snapshot-service.js').createResyncSnapshotService>
 * }} options
 */
export function createReconnectOrchestratorService({
  clock = {
    now: () => new Date()
  },
  connectionPolicyService = createConnectionPolicyService(),
  diagnosticsRepository,
  resyncSnapshotService
} = {}) {
  const sessions = new Map();

  function toKey(matchId, playerId) {
    return `${matchId}::${playerId}`;
  }

  return {
    getSession(matchId, playerId) {
      return sessions.get(toKey(matchId, playerId)) ?? null;
    },
    registerSession(input) {
      const session = createParticipantConnectionSession(input);
      sessions.set(toKey(session.matchId, session.playerId), session);
      return session;
    },
    noteDisconnect({ detectedAt = clock.now().toISOString(), matchId, playerId }) {
      const currentSession =
        sessions.get(toKey(matchId, playerId)) ??
        createParticipantConnectionSession({
          matchId,
          playerId
        });
      const updatedSession = currentSession.markDisconnected(detectedAt);
      sessions.set(toKey(matchId, playerId), updatedSession);
      return updatedSession;
    },
    recordReconnectAttempt({ attemptNumber, matchId, outcome = 'failed', playerId }) {
      const record = createReconnectAttemptRecord({
        attemptNumber,
        attemptedAt: clock.now().toISOString(),
        backoffDelayMs: connectionPolicyService.getBackoffDelayMs(attemptNumber),
        matchId,
        outcome,
        playerId
      });
      diagnosticsRepository?.recordReconnectAttempt(record);
      return record;
    },
    finalizeReconnect({ matchState, playerId }) {
      const sessionKey = toKey(matchState.matchId, playerId);
      const currentSession =
        sessions.get(sessionKey) ??
        createParticipantConnectionSession({
          matchId: matchState.matchId,
          playerId
        });
      const updatedSession = currentSession.markReconnectSucceeded({
        appliedVersion: matchState.stateVersion,
        reconnectedAt: clock.now().toISOString()
      });
      sessions.set(sessionKey, updatedSession);
      return {
        session: updatedSession,
        snapshot: resyncSnapshotService?.createSnapshot(matchState) ?? null
      };
    },
    expireReconnectWindow({ matchId, playerId }) {
      const sessionKey = toKey(matchId, playerId);
      const currentSession = sessions.get(sessionKey);
      if (!currentSession) {
        return null;
      }

      const updatedSession = currentSession.expireReconnectWindow();
      sessions.set(sessionKey, updatedSession);
      diagnosticsRepository?.recordReconnectAttempt(
        createReconnectAttemptRecord({
          attemptNumber: 1,
          attemptedAt: clock.now().toISOString(),
          backoffDelayMs: connectionPolicyService.getReconnectWindowMs(),
          matchId,
          outcome: 'deadline_expired',
          playerId
        })
      );
      return updatedSession;
    }
  };
}
