/* Purpose: Persist authoritative UC-36 metadata snapshots, alternate contexts, review flags, and latency samples in memory. */
import { cloneConnectionMetadataModel } from '../models/connectionMetadataModels.js';

function cloneArray(values) {
  return values.map((value) => cloneConnectionMetadataModel(value));
}

/**
 * Create the in-memory UC-36 metadata repository.
 */
export function createConnectionMetadataRepository() {
  const snapshotsBySubmissionId = new Map();
  const liveResultsBySubmissionId = new Map();
  const historyEntriesBySubmissionId = new Map();
  const alternateContextsBySubmissionId = new Map();
  const reviewFlagsBySubmissionId = new Map();
  const latencyObservations = [];

  return {
    getAcceptedMetadataRecord(submissionId) {
      const snapshot = snapshotsBySubmissionId.get(submissionId);
      if (!snapshot) {
        return null;
      }

      return {
        alternateContexts: cloneArray(alternateContextsBySubmissionId.get(submissionId)),
        historyEntry: cloneConnectionMetadataModel(historyEntriesBySubmissionId.get(submissionId)),
        liveResult: cloneConnectionMetadataModel(liveResultsBySubmissionId.get(submissionId)),
        reviewFlag: cloneConnectionMetadataModel(reviewFlagsBySubmissionId.get(submissionId)),
        snapshot: cloneConnectionMetadataModel(snapshot)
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
      latencyObservations.push(cloneConnectionMetadataModel(latencyObservation));
      return cloneConnectionMetadataModel(latencyObservation);
    },
    saveAcceptedMetadata({
      alternateContexts = [],
      historyEntry,
      liveResult,
      reviewFlag = null,
      snapshot
    }) {
      snapshotsBySubmissionId.set(snapshot.submissionId, cloneConnectionMetadataModel(snapshot));
      liveResultsBySubmissionId.set(
        snapshot.submissionId,
        cloneConnectionMetadataModel(liveResult)
      );
      historyEntriesBySubmissionId.set(
        snapshot.submissionId,
        cloneConnectionMetadataModel(historyEntry)
      );
      alternateContextsBySubmissionId.set(snapshot.submissionId, cloneArray(alternateContexts));

      if (reviewFlag) {
        reviewFlagsBySubmissionId.set(
          snapshot.submissionId,
          cloneConnectionMetadataModel(reviewFlag)
        );
      } else {
        reviewFlagsBySubmissionId.delete(snapshot.submissionId);
      }

      return this.getAcceptedMetadataRecord(snapshot.submissionId);
    }
  };
}
