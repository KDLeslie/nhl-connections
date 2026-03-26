/* Purpose: Detect stale updates, classify persistent desync, and resolve incidents against the authoritative version guard. */
import { createDesynchronizationIncident } from '../../models/sync/desynchronization-incident.js';
import { PERSISTENT_DESYNC_THRESHOLD_MS } from '../../models/sync/sync-policy-profile.js';
import { createVersionOrderingService } from './version-ordering-service.js';

/**
 * Create one desync detection service.
 * @param {{
 *   clock?: { now: () => Date },
 *   diagnosticsRepository?: ReturnType<import('./sync-diagnostics-repository.js').createSyncDiagnosticsRepository>,
 *   versionOrderingService?: ReturnType<import('./version-ordering-service.js').createVersionOrderingService>
 * }} options
 */
export function createDesyncDetectionService({
  clock = {
    now: () => new Date()
  },
  diagnosticsRepository,
  versionOrderingService = createVersionOrderingService()
} = {}) {
  const incidentsByKey = new Map();

  function toKey(matchId, playerId) {
    return `${matchId}::${playerId}`;
  }

  return {
    classifyIncident(matchId, playerId) {
      const incident = incidentsByKey.get(toKey(matchId, playerId));
      return {
        incident: incident ? structuredClone(incident) : null,
        persistent: incident ? incident.isPersistent(clock.now()) : false
      };
    },
    noteAuthoritativeUpdate({ authoritativeVersion, detectedClientVersion, matchId, playerId }) {
      const now = clock.now().toISOString();
      const incident = createDesynchronizationIncident({
        authoritativeVersion,
        detectedAt: now,
        detectedClientVersion,
        matchId,
        playerId
      }).markNewerAuthoritativeUpdate(now);
      incidentsByKey.set(toKey(matchId, playerId), incident);
      diagnosticsRepository?.recordIncident(incident);
      return incident;
    },
    reconcileIncomingEvent({ lastAppliedVersion, matchId, playerId, toVersion }) {
      const shouldApply = versionOrderingService.shouldApplyUpdate({
        incomingVersion: toVersion,
        lastAppliedVersion
      });
      if (shouldApply) {
        return {
          applied: true,
          ignoredAsStale: false,
          persistentDesyncThresholdMs: PERSISTENT_DESYNC_THRESHOLD_MS
        };
      }

      const incident = this.noteAuthoritativeUpdate({
        authoritativeVersion: toVersion,
        detectedClientVersion: lastAppliedVersion,
        matchId,
        playerId
      });
      return {
        applied: false,
        ignoredAsStale: true,
        incident,
        persistentDesyncThresholdMs: PERSISTENT_DESYNC_THRESHOLD_MS
      };
    },
    resolveIncident({ matchId, outcome = 'resynced', playerId }) {
      const key = toKey(matchId, playerId);
      const incident = incidentsByKey.get(key);
      if (!incident) {
        return null;
      }

      const resolvedIncident = incident.resolve({
        resolvedAt: clock.now().toISOString(),
        outcome
      });
      incidentsByKey.set(key, resolvedIncident);
      diagnosticsRepository?.updateIncident(resolvedIncident);
      return resolvedIncident;
    }
  };
}
