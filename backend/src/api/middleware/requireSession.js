/* Purpose: Provide UC-07 route-specific session guard wrappers over the shared match-submission auth policy. */

/**
 * Create route guards for turn-guess endpoints.
 * @param {{
 *   matchSubmissionAuthGuard: ReturnType<import('./matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>
 * }} options
 */
export function createRequireSession({ matchSubmissionAuthGuard }) {
  return {
    forTurnStateRead() {
      return matchSubmissionAuthGuard.requireActiveParticipant();
    },
    forTurnGuessSubmission() {
      return matchSubmissionAuthGuard.requireActiveParticipant();
    }
  };
}
