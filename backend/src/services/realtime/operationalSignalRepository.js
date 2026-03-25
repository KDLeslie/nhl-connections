/* Purpose: Store and filter UC-40 operational signals with a 30-day retention window. */
import { randomUUID } from 'node:crypto';
import { createMatchOperationalSignal } from '../../models/realtime/matchOperationalSignal.js';

const RETENTION_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function toTimestamp(value) {
  return new Date(value).getTime();
}

/**
 * Create an in-memory operational-signal repository.
 * @param {{ clock?: { now: () => Date } }} options
 */
export function createOperationalSignalRepository({
  clock = {
    now: () => new Date()
  }
} = {}) {
  const signalsByMatchId = new Map();

  function prune(matchId) {
    const signals = signalsByMatchId.get(matchId) ?? [];
    const cutoff = clock.now().getTime() - RETENTION_WINDOW_MS;
    const retained = signals.filter((signal) => toTimestamp(signal.recordedAt) >= cutoff);
    signalsByMatchId.set(matchId, retained);
  }

  return {
    listByMatch(matchId, filters = {}) {
      prune(matchId);
      return signalsByMatchId.get(matchId)
        .filter((signal) => {
          if (filters.participantId && signal.participantId !== filters.participantId) {
            return false;
          }
          if (filters.signalType && signal.signalType !== filters.signalType) {
            return false;
          }
          if (filters.from && toTimestamp(signal.recordedAt) < toTimestamp(filters.from)) {
            return false;
          }
          if (filters.to && toTimestamp(signal.recordedAt) > toTimestamp(filters.to)) {
            return false;
          }
          return true;
        })
        .map((signal) => structuredClone(signal));
    },
    record({ details, matchId, participantId = null, recordedAt, signalType, value }) {
      prune(matchId);
      const signal = createMatchOperationalSignal({
        details,
        matchId,
        participantId,
        recordedAt,
        signalId: randomUUID(),
        signalType,
        value
      });
      const signals = signalsByMatchId.get(matchId);
      signals.push(signal);
      signalsByMatchId.set(matchId, signals);
      return structuredClone(signal);
    }
  };
}
