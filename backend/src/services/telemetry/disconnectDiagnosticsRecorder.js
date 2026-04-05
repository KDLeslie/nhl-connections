/* Purpose: Capture UC-46 disconnect/reconnect and timeout telemetry for observability. */

function cloneValue(value) {
  return structuredClone(value);
}

function createEmptyRecord(matchId) {
  return {
    disconnectDetectedCount: 0,
    identityMismatchRejectCount: 0,
    matchId,
    reconnectAttemptCount: 0,
    reconnectSuccessCount: 0,
    restoreLatenciesMs: [],
    unresponsiveFallbackCount: 0
  };
}

/**
 * Create the disconnect diagnostics recorder.
 */
export function createDisconnectDiagnosticsRecorder() {
  const recordsByMatchId = new Map();

  function getRecord(matchId) {
    if (!recordsByMatchId.has(matchId)) {
      recordsByMatchId.set(matchId, createEmptyRecord(matchId));
    }
    return recordsByMatchId.get(matchId);
  }

  function recordReconnectAttempt(matchId) {
    const record = getRecord(matchId);
    record.reconnectAttemptCount += 1;
  }

  function recordReconnectSuccess(matchId, restoreLatencyMs = 0) {
    const record = getRecord(matchId);
    record.reconnectSuccessCount += 1;
    record.restoreLatenciesMs.push(restoreLatencyMs);
  }

  return {
    recordDisconnectDetected(matchId) {
      const record = getRecord(matchId);
      record.disconnectDetectedCount += 1;
    },
    recordIdentityMismatchReject(matchId) {
      const record = getRecord(matchId);
      record.identityMismatchRejectCount += 1;
    },
    recordReconnectAttempt,
    recordReconnectSuccess,
    recordUnresponsiveFallback(matchId) {
      const record = getRecord(matchId);
      record.unresponsiveFallbackCount += 1;
    },
    summarize(matchId) {
      const record = getRecord(matchId);
      const attempts = record.reconnectAttemptCount;
      const successes = record.reconnectSuccessCount;
      const totalLatency = record.restoreLatenciesMs.reduce((sum, value) => sum + value, 0);
      const averageRestoreLatencyMs =
        record.restoreLatenciesMs.length > 0 ? totalLatency / record.restoreLatenciesMs.length : 0;
      const reconnectSuccessRate = attempts > 0 ? successes / attempts : 0;

      return cloneValue({
        averageRestoreLatencyMs,
        disconnectDetectedCount: record.disconnectDetectedCount,
        identityMismatchRejectCount: record.identityMismatchRejectCount,
        matchId,
        reconnectAttemptCount: attempts,
        reconnectSuccessCount: successes,
        reconnectSuccessRate,
        unresponsiveFallbackCount: record.unresponsiveFallbackCount
      });
    }
  };
}
