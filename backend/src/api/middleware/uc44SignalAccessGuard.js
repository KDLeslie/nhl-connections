/* Purpose: Restrict UC-44 operational-signal reads to the submitting participant or an admin reviewer. */

import { ApiError } from '../error-handler.js';

export function createUc44SignalAccessGuard({
  matchRuntimeService
}) {
  return {
    requireSubmissionAccess() {
      return (request, _response, next) => {
        try {
          const submission = matchRuntimeService.getSubmission(
            request.params.matchId,
            request.params.submissionId
          );
          if (!submission) {
            throw new ApiError({
              errorCode: 'submission_not_found',
              message: `No submission exists for ${request.params.submissionId}.`,
              status: 404
            });
          }

          if (request.matchActor?.role !== 'admin') {
            const participantId = request.matchParticipant?.participantId;
            if (!participantId || submission.participantId !== participantId) {
              throw new ApiError({
                errorCode: 'match_submission_forbidden',
                message: 'Only the submitting participant may review these operational signals.',
                status: 403
              });
            }
          }

          request.uc44Submission = submission;
          next();
        } catch (error) {
          next(error);
        }
      };
    }
  };
}
