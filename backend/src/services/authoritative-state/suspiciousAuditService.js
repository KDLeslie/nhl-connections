/* Purpose: Record UC-43 suspicious-action audits, thresholds, and review queries. */
import { randomUUID } from 'node:crypto';
import {
  HIGH_SEVERITY_COUNT_THRESHOLD,
  HIGH_SEVERITY_WINDOW_MINUTES
} from './suspiciousThresholdPolicy.js';
import { sanitizeAuditLogFields } from './sanitizeAuditLogFields.js';

/**
 * Create the suspicious audit service.
 * @param {{
 *   clock: { now: () => Date }
 * }} options
 */
export function createSuspiciousAuditService({
  clock
}) {
  const recordsByMatchId = new Map();

  function getRecords(matchId) {
    const records = recordsByMatchId.get(matchId) ?? [];
    recordsByMatchId.set(matchId, records);
    return records;
  }

  function isWithinWindow(recordedAt, windowStart) {
    return Date.parse(recordedAt) >= windowStart.getTime();
  }

  return {
    list(matchId, filters = {}) {
      return getRecords(matchId).filter((record) => {
        if (filters.participantId && record.participantId !== filters.participantId) {
          return false;
        }
        if (filters.sessionId && record.sessionId !== filters.sessionId) {
          return false;
        }
        if (filters.from && Date.parse(record.recordedAt) < Date.parse(filters.from)) {
          return false;
        }
        if (filters.to && Date.parse(record.recordedAt) > Date.parse(filters.to)) {
          return false;
        }
        return true;
      }).map((record) => structuredClone(record));
    },
    record({
      actionId,
      actionPayload,
      matchId,
      participantId,
      reasonCode,
      sessionId
    }) {
      const recordedAt = clock.now().toISOString();
      const records = getRecords(matchId);
      const windowStart = new Date(clock.now().getTime() - (HIGH_SEVERITY_WINDOW_MINUTES * 60_000));
      const recentCount = records.filter(
        (record) =>
          record.participantId === participantId &&
          record.sessionId === sessionId &&
          isWithinWindow(record.recordedAt, windowStart)
      ).length;
      const severity = recentCount + 1 >= HIGH_SEVERITY_COUNT_THRESHOLD ? 'high' : 'normal';
      const record = {
        actionId,
        auditId: randomUUID(),
        matchId,
        participantId,
        payload: sanitizeAuditLogFields(actionPayload),
        reasonCode,
        recordedAt,
        sessionId,
        severity
      };
      records.push(record);
      return structuredClone(record);
    },
    summarize(matchId) {
      const records = getRecords(matchId);
      return {
        highSeverityCountThreshold: HIGH_SEVERITY_COUNT_THRESHOLD,
        highSeverityEvents: records.filter((record) => record.severity === 'high').length,
        highSeverityWindowMinutes: HIGH_SEVERITY_WINDOW_MINUTES,
        lastRecordedAt: records.at(-1)?.recordedAt ?? null,
        matchId,
        suspiciousRejectionCount: records.length
      };
    }
  };
}

