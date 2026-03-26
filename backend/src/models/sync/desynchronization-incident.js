/* Purpose: Track desynchronization incidents, persistence classification, and recovery timing for UC-42 diagnostics. */
import { PERSISTENT_DESYNC_THRESHOLD_MS } from './sync-policy-profile.js';

/**
 * Create one desynchronization incident.
 * @param {{
 *   authoritativeVersion: number,
 *   detectedAt: string,
 *   detectedClientVersion: number,
 *   incidentId?: string,
 *   matchId: string,
 *   newerAuthoritativeUpdateReceivedAt?: string | null,
 *   playerId: string,
 *   resolvedAt?: string | null,
 *   resolutionOutcome?: 'resynced' | 'disconnected_timeout' | 'match_ended' | null,
 *   timeToResyncMs?: number | null
 * }} input
 */
export function createDesynchronizationIncident({
  authoritativeVersion,
  detectedAt,
  detectedClientVersion,
  incidentId = `incident-${Math.random().toString(16).slice(2)}`,
  matchId,
  newerAuthoritativeUpdateReceivedAt = null,
  playerId,
  resolvedAt = null,
  resolutionOutcome = null,
  timeToResyncMs = null
}) {
  if (
    !Number.isInteger(authoritativeVersion) ||
    !Number.isInteger(detectedClientVersion) ||
    authoritativeVersion < detectedClientVersion
  ) {
    throw new Error('authoritativeVersion must be greater than or equal to detectedClientVersion.');
  }
  if (resolutionOutcome === 'resynced' && !Number.isInteger(timeToResyncMs)) {
    throw new Error('timeToResyncMs is required when resolutionOutcome is resynced.');
  }

  return {
    authoritativeVersion,
    detectedAt,
    detectedClientVersion,
    incidentId,
    matchId,
    newerAuthoritativeUpdateReceivedAt,
    persistentDesyncThresholdMs: PERSISTENT_DESYNC_THRESHOLD_MS,
    playerId,
    resolvedAt,
    resolutionOutcome,
    timeToResyncMs,
    isPersistent(now = new Date()) {
      if (!newerAuthoritativeUpdateReceivedAt || resolvedAt) {
        return false;
      }

      return (
        now.getTime() - new Date(newerAuthoritativeUpdateReceivedAt).getTime() >
        PERSISTENT_DESYNC_THRESHOLD_MS
      );
    },
    markNewerAuthoritativeUpdate(receivedAt) {
      return createDesynchronizationIncident({
        authoritativeVersion,
        detectedAt,
        detectedClientVersion,
        incidentId,
        matchId,
        newerAuthoritativeUpdateReceivedAt: receivedAt,
        playerId,
        resolvedAt,
        resolutionOutcome,
        timeToResyncMs
      });
    },
    resolve({ outcome, resolvedAt: nextResolvedAt }) {
      const resolvedTime = new Date(nextResolvedAt);
      return createDesynchronizationIncident({
        authoritativeVersion,
        detectedAt,
        detectedClientVersion,
        incidentId,
        matchId,
        newerAuthoritativeUpdateReceivedAt,
        playerId,
        resolvedAt: resolvedTime.toISOString(),
        resolutionOutcome: outcome,
        timeToResyncMs: resolvedTime.getTime() - new Date(detectedAt).getTime()
      });
    }
  };
}
