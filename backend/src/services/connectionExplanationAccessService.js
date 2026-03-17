/* Purpose: Enforce UC-39 participant and admin access rules for stored connection-explanation review. */
import { ApiError } from '../api/error-handler.js';
import { ROLES } from '../security/roles.js';

/**
 * Create the explanation access-control service.
 * @param {{
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createConnectionExplanationAccessService({
  matchRuntimeService
}) {
  function assertSubmissionExists(matchId, submissionId) {
    const submission = matchRuntimeService.getSubmission(matchId, submissionId);

    if (!submission) {
      throw new ApiError({
        errorCode: 'connection_explanation_not_found',
        message: 'No accepted connection explanation exists for this submission.',
        status: 404
      });
    }

    return submission;
  }

  return {
    assertCanViewSubmissionExplanation({ actor, matchId, participantId, submissionId }) {
      const submission = assertSubmissionExists(matchId, submissionId);

      if (actor.role === ROLES.ADMIN) {
        return {
          actor: { ...actor },
          submission: structuredClone(submission)
        };
      }

      if (!participantId) {
        throw new ApiError({
          errorCode: 'connection_explanation_forbidden',
          message: 'An authorized match participant identifier is required.',
          status: 403
        });
      }

      matchRuntimeService.authorizeParticipantActor({
        actor,
        matchId,
        participantId
      });

      return {
        actor: { ...actor },
        submission: structuredClone(submission)
      };
    }
  };
}
