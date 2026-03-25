/* Purpose: Emit the UC-40 ordering, resync-delay, and outage-rejection operational signals. */
import { MATCH_OPERATIONAL_SIGNAL_TYPE } from '../../models/realtime/matchOperationalSignal.js';

/**
 * Create a higher-level operational-signal emitter.
 * @param {{
 *   clock?: { now: () => Date },
 *   operationalSignalRepository: ReturnType<import('./operationalSignalRepository.js').createOperationalSignalRepository>
 * }} options
 */
export function createOperationalSignalEmitter({
  clock = {
    now: () => new Date()
  },
  operationalSignalRepository
}) {
  return {
    emitOrderingAnomaly({ detectedVersion, matchId, participantId, previousVersion }) {
      return operationalSignalRepository.record({
        details: {
          detectedVersion,
          previousVersion
        },
        matchId,
        participantId,
        recordedAt: clock.now().toISOString(),
        signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.ORDERING_ANOMALY,
        value: detectedVersion
      });
    },
    emitOutageActionRejection({ matchId, participantId, reason, retryCondition }) {
      return operationalSignalRepository.record({
        details: {
          reason,
          retryCondition
        },
        matchId,
        participantId,
        recordedAt: clock.now().toISOString(),
        signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.OUTAGE_ACTION_REJECTION,
        value: reason
      });
    },
    emitResyncDelay({ delayMs, matchId, participantId }) {
      return operationalSignalRepository.record({
        details: {
          delayMs
        },
        matchId,
        participantId,
        recordedAt: clock.now().toISOString(),
        signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
        value: delayMs
      });
    }
  };
}
