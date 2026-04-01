/* Purpose: Apply authoritative single-player practice submissions using the shared NHL validation services. */
import { ApiError } from '../../api/error-handler.js';
import {
  PRACTICE_ATTEMPT_STATUS,
  PRACTICE_SUBMISSION_OUTCOME,
  toAcceptedSubmissionPayload
} from '../types.js';

const DEFAULT_DEPENDENCY_RETRY_DELAY_MS = 50;
const DEFAULT_DEPENDENCY_RETRY_WINDOW_MS = 2000;

function isDependencyUnavailableError(error) {
  return (
    error instanceof ApiError &&
    error.status === 503 &&
    error.errorCode === 'nhl_validation_temporarily_unavailable'
  );
}

/**
 * Create the UC-30 submission orchestration service.
 * @param {{
 *   chainProgressService: ReturnType<import('./chainProgressService.js').createChainProgressService>,
 *   clock: { now: () => Date },
 *   completionResultService: ReturnType<import('./completionResultService.js').createCompletionResultService>,
 *   dependencyRetryDelayMs?: number,
 *   dependencyRetryWindowMs?: number,
 *   nhlValidationGateway: ReturnType<import('./nhlValidationGateway.js').createNhlValidationGateway>,
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>,
 *   rejectionEvaluationService: ReturnType<import('./rejectionEvaluationService.js').createRejectionEvaluationService>,
 *   sleep?: (delayMs: number) => Promise<void>,
 *   submissionOutcomeTimingService: ReturnType<import('./submissionOutcomeTimingService.js').createSubmissionOutcomeTimingService>
 * }} options
 */
export function createSubmitConnectionService({
  chainProgressService,
  clock,
  completionResultService,
  dependencyRetryDelayMs = DEFAULT_DEPENDENCY_RETRY_DELAY_MS,
  dependencyRetryWindowMs = DEFAULT_DEPENDENCY_RETRY_WINDOW_MS,
  nhlValidationGateway,
  practiceRepository,
  rejectionEvaluationService,
  sleep = (delayMs) => new Promise((resolve) => setTimeout(resolve, delayMs)),
  submissionOutcomeTimingService
}) {
  async function findTeammateEvidenceWithRetry({
    currentPlayerId,
    submittedCanonicalPlayerId
  }) {
    let retryWindowStartedAtMs = null;

    while (true) {
      if (retryWindowStartedAtMs !== null) {
        const nowMs = clock.now().getTime();
        if (nowMs > retryWindowStartedAtMs + dependencyRetryWindowMs) {
          return {
            dependencyUnavailable: true,
            retryWindowClosed: true,
            retryWindowMs: dependencyRetryWindowMs,
            teammateEvidence: null
          };
        }
      }

      try {
        return {
          dependencyUnavailable: false,
          retryWindowClosed: false,
          retryWindowMs: dependencyRetryWindowMs,
          teammateEvidence: nhlValidationGateway.findTeammateEvidence({
            currentPlayerId,
            submittedCanonicalPlayerId
          })
        };
      } catch (error) {
        if (!isDependencyUnavailableError(error)) {
          throw error;
        }

        const nowMs = clock.now().getTime();
        if (retryWindowStartedAtMs === null) {
          retryWindowStartedAtMs = nowMs;
        }

        const retryWindowClosedAtMs = retryWindowStartedAtMs + dependencyRetryWindowMs;
        if (nowMs >= retryWindowClosedAtMs) {
          return {
            dependencyUnavailable: true,
            retryWindowClosed: true,
            retryWindowMs: dependencyRetryWindowMs,
            teammateEvidence: null
          };
        }

        await sleep(Math.min(dependencyRetryDelayMs, retryWindowClosedAtMs - nowMs));
      }
    }
  }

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
    async submit({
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
        const durationMs = Math.max(clock.now().getTime() - startedAtMs, 0);
        submissionOutcomeTimingService.record({
          attemptStatus: currentAttempt?.status,
          durationMs,
          outcome,
          practiceAttemptId
        });
        return durationMs;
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
      let dependencyRetryResult = {
        dependencyUnavailable: false,
        retryWindowClosed: false,
        retryWindowMs: dependencyRetryWindowMs
      };
      if (identityResolution.resolutionStatus === 'resolved') {
        dependencyRetryResult = await findTeammateEvidenceWithRetry({
          currentPlayerId: attempt.currentPlayerId,
          submittedCanonicalPlayerId: identityResolution.canonicalPlayerId
        });
        teammateEvidence = dependencyRetryResult.teammateEvidence;
      }

      const evaluation = rejectionEvaluationService.evaluate({
        attempt,
        dependencyUnavailable: dependencyRetryResult.dependencyUnavailable,
        identityResolution,
        teammateEvidence
      });

      if (evaluation.kind === 'rejected') {
        const feedbackLatencyMs = recordTiming(evaluation.rejection.body.submissionOutcome, attempt);
        if (
          evaluation.rejection.body.submissionOutcome ===
          PRACTICE_SUBMISSION_OUTCOME.REJECTED_DEPENDENCY_UNAVAILABLE
        ) {
          evaluation.rejection.body.feedbackLatencyMs = feedbackLatencyMs;
          evaluation.rejection.body.retryWindowClosed = dependencyRetryResult.retryWindowClosed;
          evaluation.rejection.body.retryWindowMs = dependencyRetryResult.retryWindowMs;
        }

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
