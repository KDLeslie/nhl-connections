/* Purpose: Record in-memory load, update, and resync timing metrics for spectator-chain flows. */

function cloneRecord(record) {
  return structuredClone(record);
}

/**
 * Create simple spectator-chain metrics collectors for tests and diagnostics.
 */
export function createSpectatorChainMetrics() {
  const loadRecords = [];
  const resyncRecords = [];
  const updateRecords = [];

  return {
    clear() {
      loadRecords.length = 0;
      resyncRecords.length = 0;
      updateRecords.length = 0;
    },
    listLoadRecords() {
      return loadRecords.map(cloneRecord);
    },
    listResyncRecords() {
      return resyncRecords.map(cloneRecord);
    },
    listUpdateRecords() {
      return updateRecords.map(cloneRecord);
    },
    recordLoadDuration(record) {
      loadRecords.push(cloneRecord(record));
      return cloneRecord(record);
    },
    recordResyncDuration(record) {
      resyncRecords.push(cloneRecord(record));
      return cloneRecord(record);
    },
    recordUpdateDuration(record) {
      updateRecords.push(cloneRecord(record));
      return cloneRecord(record);
    }
  };
}

