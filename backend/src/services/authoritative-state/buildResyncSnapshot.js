/* Purpose: Build the UC-43 reconnect snapshot payload required before clients are treated as in-sync. */

/**
 * Create the resync snapshot builder.
 */
export function createBuildResyncSnapshot() {
  return {
    build(match) {
      return {
        authoritativeStateSnapshot: structuredClone(match.state),
        clientSyncState: 'in_sync',
        matchId: match.matchId,
        resyncRequired: true,
        stateVersion: match.state.stateVersion
      };
    }
  };
}

