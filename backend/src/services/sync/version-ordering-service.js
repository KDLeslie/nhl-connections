/* Purpose: Guard UC-42 authoritative update ordering so stale or out-of-order messages cannot regress client state. */

/**
 * Create version comparison helpers for synchronization state.
 */
export function createVersionOrderingService() {
  return {
    assertNextVersion({ currentVersion, nextVersion }) {
      if (!Number.isInteger(currentVersion) || !Number.isInteger(nextVersion)) {
        throw new Error('Synchronization versions must be integers.');
      }
      if (nextVersion <= currentVersion) {
        throw new Error('nextVersion must be greater than currentVersion.');
      }
    },
    compareVersions(leftVersion, rightVersion) {
      if (leftVersion === rightVersion) {
        return 0;
      }

      return leftVersion > rightVersion ? 1 : -1;
    },
    shouldApplyUpdate({ incomingVersion, lastAppliedVersion }) {
      if (!Number.isInteger(incomingVersion) || !Number.isInteger(lastAppliedVersion)) {
        throw new Error('Synchronization versions must be integers.');
      }

      return incomingVersion > lastAppliedVersion;
    }
  };
}
