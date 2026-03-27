/* Purpose: Record UC-44 rejection, timer-integrity, and retry-terminal signals for submission-level review. */

import { UC44_SIGNAL_TYPE } from '../validation/uc44/policies.js';

function cloneRecord(record) {
  return structuredClone(record);
}

function toSubmissionKey(matchId, submissionId) {
  return `${matchId}::${submissionId}`;
}

/**
 * Create the UC-44 operational-signal service.
 */
export function createOperationalSignalsService() {
  const signalsBySubmission = new Map();

  function record(signal) {
    const submissionKey = toSubmissionKey(signal.matchId, signal.submissionId);
    const existingSignals = signalsBySubmission.get(submissionKey) ?? [];
    existingSignals.push(cloneRecord(signal));
    signalsBySubmission.set(submissionKey, existingSignals);
    return cloneRecord(signal);
  }

  return {
    listSubmissionSignals({ matchId, submissionId }) {
      return (signalsBySubmission.get(toSubmissionKey(matchId, submissionId)) ?? []).map(cloneRecord);
    },
    record,
    recordRejectedReasonCategories({ errors, matchId, participantId, recordedAt, submissionId }) {
      for (const error of errors ?? []) {
        if (typeof error?.reasonCategory !== 'string') {
          continue;
        }

        record({
          matchId,
          participantId,
          recordedAt,
          signalType: UC44_SIGNAL_TYPE.REJECTED_REASON_CATEGORY,
          signalValue: error.reasonCategory,
          submissionId
        });
      }
    },
    recordRetryTerminalOutcome({ matchId, participantId, recordedAt, signalValue, submissionId }) {
      record({
        matchId,
        participantId,
        recordedAt,
        signalType: UC44_SIGNAL_TYPE.RETRY_TERMINAL_OUTCOME,
        signalValue,
        submissionId
      });
    },
    recordTimerIntegrityUnchanged({ matchId, participantId, recordedAt, submissionId }) {
      record({
        matchId,
        participantId,
        recordedAt,
        signalType: UC44_SIGNAL_TYPE.TIMER_INTEGRITY_OUTCOME,
        signalValue: 'unchanged',
        submissionId
      });
    }
  };
}
