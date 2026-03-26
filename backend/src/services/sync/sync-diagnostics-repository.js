/* Purpose: Store UC-42 reconnect and desynchronization diagnostics in memory for testable observability flows. */

function cloneArray(items) {
  return items.map((item) => structuredClone(item));
}

/**
 * Create one in-memory synchronization diagnostics repository.
 */
export function createSyncDiagnosticsRepository() {
  const reconnectAttempts = [];
  const incidents = [];

  return {
    listReconnectAttempts(matchId) {
      return cloneArray(reconnectAttempts.filter((attempt) => attempt.matchId === matchId));
    },
    listIncidents({ from, matchId, playerId, to } = {}) {
      return cloneArray(
        incidents.filter((incident) => {
          if (matchId && incident.matchId !== matchId) {
            return false;
          }
          if (playerId && incident.playerId !== playerId) {
            return false;
          }
          if (from && new Date(incident.detectedAt).getTime() < new Date(from).getTime()) {
            return false;
          }
          if (to && new Date(incident.detectedAt).getTime() > new Date(to).getTime()) {
            return false;
          }
          return true;
        })
      );
    },
    recordReconnectAttempt(record) {
      reconnectAttempts.push(structuredClone(record));
      return structuredClone(record);
    },
    recordIncident(incident) {
      incidents.push(structuredClone(incident));
      return structuredClone(incident);
    },
    updateIncident(updatedIncident) {
      const index = incidents.findIndex((incident) => incident.incidentId === updatedIncident.incidentId);
      if (index >= 0) {
        incidents[index] = structuredClone(updatedIncident);
      }

      return structuredClone(updatedIncident);
    },
    getSummary(matchId, persistentDesyncThresholdMs) {
      const scopedIncidents = incidents.filter((incident) => incident.matchId === matchId);
      const scopedAttempts = reconnectAttempts.filter((attempt) => attempt.matchId === matchId);
      const successfulResyncs = scopedIncidents.filter(
        (incident) => incident.resolutionOutcome === 'resynced' && Number.isInteger(incident.timeToResyncMs)
      );
      const totalResyncTime = successfulResyncs.reduce(
        (sum, incident) => sum + incident.timeToResyncMs,
        0
      );

      return {
        averageResyncTimeMs:
          successfulResyncs.length > 0 ? totalResyncTime / successfulResyncs.length : null,
        desyncIncidentCount: scopedIncidents.length,
        latestIncidentAt: scopedIncidents.at(-1)?.detectedAt ?? null,
        matchId,
        persistentDesyncThresholdMs,
        reconnectAttemptCount: scopedAttempts.length,
        reconnectFailureCount: scopedAttempts.filter((attempt) => attempt.outcome !== 'success').length,
        reconnectSuccessCount: scopedAttempts.filter((attempt) => attempt.outcome === 'success').length
      };
    }
  };
}
