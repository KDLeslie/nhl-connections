/* Purpose: Persist authoritative UC-39 explanation snapshots, supporting records, warnings, and latency samples in memory. */
import { cloneConnectionExplanationModel } from '../models/connectionExplanationModels.js';

function cloneArray(values = []) {
  return values.map((value) => cloneConnectionExplanationModel(value));
}

/**
 * Create the in-memory UC-39 explanation repository.
 */
export function createConnectionExplanationRepository() {
  const snapshotsBySubmissionId = new Map();
  const evidenceBySubmissionId = new Map();
  const liveResultsBySubmissionId = new Map();
  const historyEntriesBySubmissionId = new Map();
  const warningRecordsBySubmissionId = new Map();
  const supportingRecordsBySubmissionId = new Map();
  const latencyObservations = [];

  return {
    getAcceptedExplanationRecord(submissionId) {
      const snapshot = snapshotsBySubmissionId.get(submissionId);
      if (!snapshot) {
        return null;
      }

      return {
        historyEntry: cloneConnectionExplanationModel(historyEntriesBySubmissionId.get(submissionId)),
        liveResult: cloneConnectionExplanationModel(liveResultsBySubmissionId.get(submissionId)),
        snapshot: cloneConnectionExplanationModel(snapshot),
        supportingEvidenceRecord: cloneConnectionExplanationModel(
          evidenceBySubmissionId.get(submissionId)
        ),
        supportingRecords: cloneArray(supportingRecordsBySubmissionId.get(submissionId)),
        warningRecord: cloneConnectionExplanationModel(warningRecordsBySubmissionId.get(submissionId))
      };
    },
    getLatencySummary() {
      if (latencyObservations.length === 0) {
        return {
          qualifyingCount: 0,
          thresholdMs: 1000,
          totalCount: 0,
          withinThresholdCount: 0,
          withinThresholdRate: 0
        };
      }

      const withinThresholdCount = latencyObservations.filter(
        (entry) => entry.displayLatencyMs <= 1000
      ).length;

      return {
        qualifyingCount: latencyObservations.length,
        thresholdMs: 1000,
        totalCount: latencyObservations.length,
        withinThresholdCount,
        withinThresholdRate: withinThresholdCount / latencyObservations.length
      };
    },
    listLatencyObservations() {
      return cloneArray(latencyObservations);
    },
    recordLatencyObservation(latencyObservation) {
      latencyObservations.push(cloneConnectionExplanationModel(latencyObservation));
      return cloneConnectionExplanationModel(latencyObservation);
    },
    saveAcceptedExplanation({
      historyEntry,
      liveResult,
      snapshot,
      supportingEvidenceRecord,
      supportingRecords = [],
      warningRecord = null
    }) {
      snapshotsBySubmissionId.set(
        snapshot.submissionId,
        cloneConnectionExplanationModel(snapshot)
      );
      evidenceBySubmissionId.set(
        snapshot.submissionId,
        cloneConnectionExplanationModel(supportingEvidenceRecord)
      );
      liveResultsBySubmissionId.set(
        snapshot.submissionId,
        cloneConnectionExplanationModel(liveResult)
      );
      historyEntriesBySubmissionId.set(
        snapshot.submissionId,
        cloneConnectionExplanationModel(historyEntry)
      );
      supportingRecordsBySubmissionId.set(snapshot.submissionId, cloneArray(supportingRecords));

      if (warningRecord) {
        warningRecordsBySubmissionId.set(
          snapshot.submissionId,
          cloneConnectionExplanationModel(warningRecord)
        );
      } else {
        warningRecordsBySubmissionId.delete(snapshot.submissionId);
      }

      return this.getAcceptedExplanationRecord(snapshot.submissionId);
    }
  };
}
