/* Purpose: Apply authoritative single-player practice submissions using the shared NHL validation services. */
import { ApiError } from '../../api/error-handler.js';
import {
  PRACTICE_ATTEMPT_STATUS,
  PRACTICE_SUBMISSION_OUTCOME,
  toAcceptedSubmissionPayload
} from '../types.js';

/**
 * Create the UC-30 submission orchestration service.
 * @param {{
 *   chainProgressService: ReturnType<import('./chainProgressService.js').createChainProgressService>,
 *   clock: { now: () => Date },
 *   completionResultService: ReturnType<import('./completionResultService.js').createCompletionResultService>,
 *   nhlValidationGateway: ReturnType<import('./nhlValidationGateway.js').createNhlValidationGateway>,
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>,
 *   rejectionEvaluationService: ReturnType<import('./rejectionEvaluationService.js').createRejectionEvaluationService>,
 *   submissionOutcomeTimingService: ReturnType<import('./submissionOutcomeTimingService.js').createSubmissionOutcomeTimingService>
 * }} options
 */
export function createSubmitConnectionService({
  chainProgressService,
  clock,
  completionResultService,
  nhlValidationGateway,
  practiceRepository,
  rejectionEvaluationService,
  submissionOutcomeTimingService
}) {
  return {
    /**
     * Submit one player guess against an active practice attempt.
     * @param {{
     *   practiceAttemptId: string,
     *   sessionKey: string,
     *   submittedCanonicalPlayerId?: string,
     *   submittedPlayerText: string
     * }} options
     */
    submit({
      practiceAttemptId,
      sessionKey,
      submittedCanonicalPlayerId,
      submittedPlayerText
    }) {
      const startedAtMs = clock.now().getTime();
      const attempt = practiceRepository.getAccessibleAttempt({
        practiceAttemptId,
        sessionKey
      });

      function recordTiming(outcome, currentAttempt) {
        submissionOutcomeTimingService.record({
          attemptStatus: currentAttempt?.status,
          durationMs: Math.max(clock.now().getTime() - startedAtMs, 0),
          outcome,
          practiceAttemptId
        });
      }

      if (attempt.status !== PRACTICE_ATTEMPT_STATUS.ACTIVE) {
        throw new ApiError({
          details: {
            completionResult: attempt.completionResult ?? null,
            status: attempt.status
          },
          errorCode: 'practice_attempt_not_active',
          message: 'This practice attempt is no longer active.',
          status: 409
        });
      }

      const occurredAt = clock.now().toISOString();
      const selectedResolution =
        typeof submittedCanonicalPlayerId === 'string' && submittedCanonicalPlayerId.trim().length > 0
          ? nhlValidationGateway.resolveSelectedPlayer({
              occurredAt,
              submittedCanonicalPlayerId,
              submittedPlayerText
            })
          : null;
      const identityResolution =
        selectedResolution?.resolutionStatus === 'resolved'
          ? selectedResolution
          : nhlValidationGateway.resolveSubmittedPlayer({
              currentPlayerId: attempt.currentPlayerId,
              occurredAt,
              submittedPlayerText
            });

      let teammateEvidence = null;
      let dependencyUnavailable = false;
      if (identityResolution.resolutionStatus === 'resolved') {
        try {
          teammateEvidence = nhlValidationGateway.findTeammateEvidence({
            currentPlayerId: attempt.currentPlayerId,
            submittedCanonicalPlayerId: identityResolution.canonicalPlayerId
          });
        } catch (error) {
          if (
            error instanceof ApiError &&
            error.status === 503 &&
            error.errorCode === 'nhl_validation_temporarily_unavailable'
          ) {
            dependencyUnavailable = true;
          } else {
            throw error;
          }
        }
      }

      const evaluation = rejectionEvaluationService.evaluate({
        attempt,
        dependencyUnavailable,
        identityResolution,
        teammateEvidence
      });

      if (evaluation.kind === 'rejected') {
        recordTiming(evaluation.rejection.body.submissionOutcome, attempt);
        return evaluation.rejection;
      }

      const acceptedAttempt = practiceRepository.updateAttempt(practiceAttemptId, (currentAttempt) =>
        chainProgressService.applyAcceptedSubmission({
          acceptedPlayerId: evaluation.canonicalPlayerId,
          attempt: currentAttempt
        })
      );

      const completionResult = completionResultService.finalizeIfCompleted({
        attempt: acceptedAttempt,
        occurredAt
      });
      const finalAttempt =
        completionResult.didComplete
          ? practiceRepository.updateAttempt(practiceAttemptId, () => completionResult.attempt)
          : acceptedAttempt;

      recordTiming(
        completionResult.didComplete
          ? PRACTICE_ATTEMPT_STATUS.COMPLETED
          : PRACTICE_SUBMISSION_OUTCOME.ACCEPTED,
        finalAttempt
      );

      return {
        body: toAcceptedSubmissionPayload({
          attempt: finalAttempt,
          getPlayerById: (playerId) => nhlValidationGateway.getPlayerById(playerId)
        }),
        status: 200
      };
    }
  };
}
