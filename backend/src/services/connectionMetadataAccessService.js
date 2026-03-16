/* Purpose: Enforce UC-36 participant and admin access rules for stored connection-metadata review. */
import { ApiError } from '../api/error-handler.js';
import { ROLES } from '../security/roles.js';

/**
 * Create the metadata access-control service.
 * @param {{
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createConnectionMetadataAccessService({
  matchRuntimeService
}) {
  function assertSubmissionExists(matchId, submissionId) {
    const submission = matchRuntimeService.getSubmission(matchId, submissionId);

    if (!submission) {
      throw new ApiError({
        errorCode: 'connection_metadata_not_found',
        message: 'No accepted connection metadata exists for this submission.',
        status: 404
      });
    }

    return submission;
  }

  return {
    assertCanViewSubmissionMetadata({ actor, matchId, participantId, submissionId }) {
      const submission = assertSubmissionExists(matchId, submissionId);

      if (actor.role === ROLES.ADMIN) {
        return {
          actor: { ...actor },
          submission: structuredClone(submission)
        };
      }

      if (!participantId) {
        throw new ApiError({
          errorCode: 'connection_metadata_forbidden',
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
