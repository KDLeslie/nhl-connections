/* Purpose: Track degraded validation read mode while graph indexing catch-up is in progress. */

import { VALIDATION_READ_MODES } from './relationship-update-batch.js';

export const LAG_INCIDENT_STATUSES = Object.freeze({
  MITIGATING: 'mitigating',
  OPEN: 'open',
  RESOLVED: 'resolved'
});

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create one lag incident for a degraded indexing batch.
 * @param {{
 *   batchId: string,
 *   detectedAt: string,
 *   lagIncidentId?: string
 * }} input
 */
export function createIndexingLagIncident(input) {
  assertNonEmptyString(input.batchId, 'batchId');
  assertNonEmptyString(input.detectedAt, 'detectedAt');

  return {
    alertIssued: true,
    batchId: input.batchId.trim(),
    detectedAt: input.detectedAt,
    incidentStatus: LAG_INCIDENT_STATUSES.OPEN,
    lagIncidentId: input.lagIncidentId ?? `${input.batchId.trim()}::lag`,
    resolvedAt: null,
    validationReadMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
  };
}

/**
 * Mark a lag incident as actively mitigating.
 * @param {ReturnType<typeof createIndexingLagIncident>} incident
 */
export function markIndexingLagMitigating(incident) {
  return {
    ...incident,
    incidentStatus: LAG_INCIDENT_STATUSES.MITIGATING
  };
}

/**
 * Resolve a lag incident after query-ready indexing catches up.
 * @param {ReturnType<typeof createIndexingLagIncident>} incident
 * @param {string} resolvedAt
 */
export function resolveIndexingLagIncident(incident, resolvedAt) {
  return {
    ...incident,
    incidentStatus: LAG_INCIDENT_STATUSES.RESOLVED,
    resolvedAt
  };
}
