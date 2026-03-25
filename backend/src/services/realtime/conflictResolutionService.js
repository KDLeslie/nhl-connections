/* Purpose: Resolve UC-40 competing submissions using first valid server-received ordering. */

/**
 * Create the realtime conflict-resolution service.
 */
export function createConflictResolutionService() {
  return {
    resolve({ existingAcceptedAction, nextAction }) {
      if (!existingAcceptedAction) {
        return {
          conflicted: false,
          winningAction: nextAction
        };
      }

      return {
        conflicted: true,
        rejectedActionIds: [nextAction.actionId],
        winningAction: existingAcceptedAction
      };
    }
  };
}
