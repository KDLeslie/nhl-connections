/* Purpose: Detect UC-46 disconnect/unresponsive events and update participant state. */

/**
 * Create the disconnect detection service.
 * @param {{
 *   connectionStatePolicy: ReturnType<import('./connectionStatePolicy.js').createConnectionStatePolicy>,
 *   connectionStatusGateway: ReturnType<import('../../realtime/connectionStatusGateway.js').createConnectionStatusGateway>,
 *   disconnectDiagnosticsRecorder: ReturnType<import('../telemetry/disconnectDiagnosticsRecorder.js').createDisconnectDiagnosticsRecorder>
 * }} options
 */
export function createDisconnectDetectionService({
  connectionStatePolicy,
  connectionStatusGateway,
  disconnectDiagnosticsRecorder
}) {
  function notifyOpponentStatus(match, participantId, status) {
    if (status === 'opponent_disconnected') {
      return connectionStatusGateway.publishOpponentDisconnected({
        matchId: match.matchId,
        subjectParticipantId: participantId
      });
    }

    return connectionStatusGateway.publishOpponentReconnected({
      matchId: match.matchId,
      subjectParticipantId: participantId
    });
  }

  return {
    getParticipantState({ matchId, participantId }) {
      return connectionStatePolicy.ensureState({
        matchId,
        participantId
      });
    },
    markDisconnected({ match, participantId, reason = 'explicit_disconnect' }) {
      const next = connectionStatePolicy.markDisconnected({
        matchId: match.matchId,
        participantId,
        reason
      });
      disconnectDiagnosticsRecorder.recordDisconnectDetected(match.matchId);
      notifyOpponentStatus(match, participantId, 'opponent_disconnected');
      return next;
    },
    markReconnected({ match, participantId }) {
      const next = connectionStatePolicy.markConnected({
        matchId: match.matchId,
        participantId
      });
      notifyOpponentStatus(match, participantId, 'opponent_reconnected');
      return next;
    },
    markUnresponsive({ match, participantId, reason = 'unresponsive_timeout' }) {
      const next = connectionStatePolicy.markUnresponsive({
        matchId: match.matchId,
        participantId,
        reason
      });
      disconnectDiagnosticsRecorder.recordUnresponsiveFallback(match.matchId);
      return next;
    }
  };
}
