/* Purpose: Orchestrate UC-45 duplicate-prevention validation and response handling. */

import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  createRejectedTurnResponse,
  createTurnValidationError,
  createUnavailableTurnResponse
} from '../api/errors/turnSubmissionErrors.js';
import { createPowerupBlockedValidationError } from '../validation/uc44/powerup-blocked-message.js';
import { ApiError } from '../api/error-handler.js';

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function buildDuplicateMessage(playerName) {
  const safeName = normalizeOptionalString(playerName) ?? 'This player';
  return `Duplicate submission: ${safeName} has already been used in this match. Choose a different player.`;
}

function buildDuplicateError({
  canonicalPlayerId,
  conflict,
  displayName,
  priorChainEntryId,
  priorOrderIndex
}) {
  const error = createTurnValidationError({
    canonicalPlayerId,
    message: buildDuplicateMessage(displayName),
    nextStep: 'Submit a different player.',
    nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER,
    priorChainEntryId,
    priorOrderIndex,
    reasonCategory: TURN_REASON_CATEGORY.DUPLICATE_SUBMISSION,
    reasonCode: 'duplicate_player'
  });

  return {
    ...error,
    conflictResolutionPolicy: 'serverAcceptedAt_then_submissionId_lexicographic',
    tieBreakApplied: conflict?.tieBreakApplied ?? false,
    wonBySubmissionId: conflict?.wonBySubmissionId ?? null
  };
}

function resolveBlockingPolicy(match, canonicalPlayerId, participantId, submittedPlayerName) {
  const policy = (match?.blockedPlayerPolicies ?? []).find(
    (candidate) =>
      candidate.blockedCanonicalPlayerId === canonicalPlayerId &&
      (!candidate.participantId || candidate.participantId === participantId)
  );

  if (!policy) {
    return null;
  }

  return createPowerupBlockedValidationError({
    blockedPlayerName: policy.blockedPlayerName ?? submittedPlayerName,
    blockingOpponentDisplayName: policy.blockingOpponentDisplayName ?? 'the opponent',
    canonicalPlayerId
  });
}

/**
 * Create the submission validation service for UC-45.
 * @param {{
 *   clock: { now: () => Date },
 *   canonicalPlayerResolver: ReturnType<import('../validation/canonicalPlayerResolver.js').createCanonicalPlayerResolver>,
 *   connectionValidationService: ReturnType<import('./validation/connectionValidationService.js').createConnectionValidationService>,
 *   dependencyPolicyService: ReturnType<import('./dependencyPolicyService.js').createDependencyPolicyService>,
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   playerSubmissionValidationService?: ReturnType<import('./playerSubmissionValidationService.js').createPlayerSubmissionValidationService>,
 *   submissionFeedbackPublisher: ReturnType<import('../realtime/submissionFeedbackPublisher.js').createSubmissionFeedbackPublisher>,
 *   submissionLatencyMetricsService: ReturnType<import('./submissionLatencyMetricsService.js').createSubmissionLatencyMetricsService>,
 *   turnChannel?: { publishValidationResult: (options: { matchId: string, payload: Record<string, unknown> }) => void },
 *   turnInputService?: ReturnType<import('./turnInputService.js').createTurnInputService>,
 *   unavailableGuidanceService: ReturnType<import('./unavailableGuidanceService.js').createUnavailableGuidanceService>,
 *   unavailableResponseFactory?: (options: { submissionId: string }) => { body: Record<string, unknown>, status: number },
 *   usedPlayerReservationStore: ReturnType<import('./usedPlayerReservationStore.js').createUsedPlayerReservationStore>
 * }} options
 */
export function createSubmissionValidationService({
  clock,
  canonicalPlayerResolver,
  connectionValidationService,
  dependencyPolicyService,
  matchRuntimeService,
  playerSubmissionValidationService,
  submissionFeedbackPublisher,
  submissionLatencyMetricsService,
  turnChannel = {
    publishValidationResult() {}
  },
  turnInputService,
  unavailableGuidanceService,
  unavailableResponseFactory,
  usedPlayerReservationStore
}) {
  const uc44ValidationService = playerSubmissionValidationService ?? {
    buildRejectedResponse({ errors, status = 409, submissionId, validationStatus = 'rejected' }) {
      const response = createRejectedTurnResponse({
        errors,
        status,
        submissionId,
        validationStatus
      });
      response.body.message = errors[0]?.message ?? null;
      response.body.reasonCode = errors[0]?.reasonCode ?? null;
      return response;
    }
  };
  const inputService = turnInputService ?? {
    validateSubmittedPlayerText(submittedPlayerText) {
      return {
        error: null,
        isValid: true,
        normalizedText: typeof submittedPlayerText === 'string' ? submittedPlayerText : ''
      };
    }
  };

  function buildRejectedEvent({
    canonicalPlayerId,
    participantId,
    responseBody,
    submissionId,
    validationStatus
  }) {
    return {
      canonicalPlayerId,
      dismissalTimerRestarted: responseBody.dismissalTimerRestarted ?? false,
      errors: responseBody.errors,
      messageAutoDismissSeconds: responseBody.messageAutoDismissSeconds ?? null,
      messageGroupId: responseBody.messageGroupId ?? null,
      participantId,
      replacedPriorMessageGroup: responseBody.replacedPriorMessageGroup ?? false,
      replacedPriorMessageGroupId: responseBody.replacedPriorMessageGroupId ?? null,
      stateChanged: false,
      submissionId,
      timerBehavior: responseBody.timerBehavior ?? 'running_unchanged',
      turnAdvanced: false,
      validationStatus
    };
  }

  function buildUnavailableEvent({ participantId, responseBody, submissionId }) {
    return {
      dismissalTimerRestarted: responseBody.dismissalTimerRestarted ?? false,
      messageAutoDismissSeconds: responseBody.messageAutoDismissSeconds ?? null,
      messageGroupId: responseBody.messageGroupId ?? null,
      participantId,
      replacedPriorMessageGroup: responseBody.replacedPriorMessageGroup ?? false,
      replacedPriorMessageGroupId: responseBody.replacedPriorMessageGroupId ?? null,
      retryContext: responseBody.retryContext ?? null,
      stateChanged: false,
      submissionId,
      timerBehavior: responseBody.timerBehavior ?? 'running_unchanged',
      turnAdvanced: false,
      validationStatus: responseBody.validationStatus ?? 'validation_unavailable'
    };
  }

  function publishFeedback({ matchId, participantId, responseBody }) {
    submissionFeedbackPublisher.publish({
      matchId,
      payload: {
        canonicalPlayerId: responseBody.canonicalPlayerId,
        errors: responseBody.errors,
        participantId,
        retryContext: responseBody.retryContext,
        serverAcceptedAt: responseBody.serverAcceptedAt,
        stateChanged: responseBody.stateChanged,
        submissionId: responseBody.submissionId,
        turnAdvanced: responseBody.turnAdvanced,
        validationStatus: responseBody.validationStatus
      }
    });
  }

  function publishValidationResult({ matchId, payload }) {
    turnChannel.publishValidationResult({
      matchId,
      payload
    });
  }

  function finalizeDuplicate({
    matchId,
    participantId,
    response,
    submissionId,
    submittedPlayerText,
    turnId
  }) {
    matchRuntimeService.registerSubmission({
      matchId,
      participantId,
      receivedAt: clock.now().toISOString(),
      submissionId,
      submittedPlayerText,
      turnId: turnId ?? 'turn-unknown'
    });

    matchRuntimeService.finalizeSubmission({
      eventPayload: {
        participantId,
        stateChanged: false,
        submissionId,
        turnAdvanced: false,
        validationStatus: response.body.validationStatus
      },
      matchId,
      outcome: 'rejected_duplicate',
      response,
      submissionId
    });
  }

  function buildUnavailableResponse({ submissionId }) {
    const guidance = unavailableGuidanceService.buildGuidance();
    return createUnavailableTurnResponse({
      retryContext: {
        reasonCode: guidance.reasonCode,
        retryMode: guidance.retryMode,
        stateExpectation: guidance.stateExpectationCode,
        guidanceMessage: guidance.guidanceMessage
      },
      submissionId
    });
  }

  const buildUnavailable = unavailableResponseFactory ?? buildUnavailableResponse;

  return {
    cancelSubmission({ matchId, participantId, submissionId }) {
      const submission = matchRuntimeService.getSubmission(matchId, submissionId);
      if (!submission) {
        throw new ApiError({
          errorCode: 'submission_not_found',
          message: `No submission exists for ${submissionId}.`,
          status: 404
        });
      }
      if (submission.participantId !== participantId) {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Only the submitting participant may cancel this submission.',
          status: 403
        });
      }
      if (submission.outcome && submission.outcome !== 'blocked_ambiguous_identity') {
        throw new ApiError({
          errorCode: 'submission_not_cancelable',
          message: 'Only pending submissions can be canceled.',
          status: 409
        });
      }

      const response = {
        body: {
          stateChanged: false,
          submissionId,
          validationPerformed: false,
          validationStatus: 'canceled'
        },
        status: 200
      };

      matchRuntimeService.finalizeSubmission({
        eventPayload: {
          participantId,
          stateChanged: false,
          submissionId,
          turnAdvanced: false,
          validationStatus: 'canceled'
        },
        matchId,
        outcome: 'canceled',
        response,
        submissionId
      });

      publishFeedback({ matchId, participantId, responseBody: response.body });
      return response;
    },
    submitSubmission({
      matchId,
      participantId,
      submissionId,
      submittedCanonicalPlayerId,
      submittedPlayerText,
      turnId
    }) {
      const existingSubmission = matchRuntimeService.getSubmission(matchId, submissionId);
      if (existingSubmission?.response) {
        const response = structuredClone(existingSubmission.response);
        if (
          existingSubmission.outcome === 'accepted' &&
          response?.body &&
          !response.body.serverAcceptedAt &&
          existingSubmission.receivedAt
        ) {
          response.body.serverAcceptedAt = existingSubmission.receivedAt;
        }
        return response;
      }

      const receivedAt = clock.now().toISOString();
      const dependencyEvaluation = dependencyPolicyService.evaluate({
        submissionId
      });

      if (dependencyEvaluation.fallbackApplied) {
        const response = buildUnavailable({ submissionId });
        publishValidationResult({
          matchId,
          payload: buildUnavailableEvent({
            participantId,
            responseBody: response.body,
            submissionId
          })
        });
        publishFeedback({ matchId, participantId, responseBody: response.body });
        return response;
      }

      const inputValidation = inputService.validateSubmittedPlayerText(submittedPlayerText);

      if (!inputValidation.isValid) {
        matchRuntimeService.registerSubmission({
          matchId,
          participantId,
          receivedAt,
          submissionId,
          submittedPlayerText: inputValidation.normalizedText,
          turnId: turnId ?? 'turn-unknown'
        });
        const response = uc44ValidationService.buildRejectedResponse({
          errors: [inputValidation.error],
          matchId,
          participantId,
          serverTimestamp: receivedAt,
          submissionId,
          validationStatus: 'rejected'
        });
        matchRuntimeService.finalizeSubmission({
          eventPayload: {
            participantId,
            stateChanged: false,
            submissionId,
            turnAdvanced: false,
            validationStatus: response.body.validationStatus
          },
          matchId,
          outcome: 'rejected',
          response,
          submissionId
        });
        publishValidationResult({
          matchId,
          payload: buildRejectedEvent({
            canonicalPlayerId: null,
            participantId,
            responseBody: response.body,
            submissionId,
            validationStatus: response.body.validationStatus
          })
        });
        publishFeedback({ matchId, participantId, responseBody: response.body });
        return response;
      }

      const match = matchRuntimeService.getMatch(matchId);
      const resolution = canonicalPlayerResolver.resolve({
        currentPlayerId: match?.currentPlayerId ?? '',
        occurredAt: receivedAt,
        submittedCanonicalPlayerId,
        submittedPlayerText: inputValidation.normalizedText
      });

      if (resolution?.resolutionStatus === 'unavailable') {
        const response = buildUnavailable({ submissionId });
        publishValidationResult({
          matchId,
          payload: buildUnavailableEvent({
            participantId,
            responseBody: response.body,
            submissionId
          })
        });
        publishFeedback({ matchId, participantId, responseBody: response.body });
        return response;
      }

      const canonicalPlayerId =
        typeof resolution?.canonicalPlayerId === 'string' ? resolution.canonicalPlayerId : null;
      let reservationStatus = null;

      if (canonicalPlayerId) {
        usedPlayerReservationStore.seedFromChain({
          chainPlayerIds: match?.chainPlayerIds ?? [],
          matchId
        });

        const reservation = usedPlayerReservationStore.beginReservation({
          canonicalPlayerId,
          matchId,
          participantId,
          serverAcceptedAt: receivedAt,
          submissionId
        });
        reservationStatus = reservation.status;

        if (reservation.status === 'unavailable') {
          const response = buildUnavailable({ submissionId });
          publishValidationResult({
            matchId,
            payload: buildUnavailableEvent({
              participantId,
              responseBody: response.body,
              submissionId
            })
          });
          publishFeedback({ matchId, participantId, responseBody: response.body });
          return response;
        }

        if (reservation.status === 'duplicate') {
          const priorIndex = match?.chainPlayerIds?.indexOf(canonicalPlayerId) ?? -1;
          const displayName =
            canonicalPlayerResolver.getDisplayName(canonicalPlayerId) ?? inputValidation.normalizedText;
          const powerupBlockedError = resolveBlockingPolicy(
            match,
            canonicalPlayerId,
            participantId,
            displayName
          );
          const errors = [
            buildDuplicateError({
              canonicalPlayerId,
              conflict: reservation.conflict,
              displayName,
              priorChainEntryId: priorIndex >= 0 ? `chain-entry-${priorIndex}` : undefined,
              priorOrderIndex: priorIndex >= 0 ? priorIndex : undefined
            })
          ];

          if (powerupBlockedError) {
            errors.push(powerupBlockedError);
          }

          const response = uc44ValidationService.buildRejectedResponse({
            errors,
            matchId,
            participantId,
            serverTimestamp: receivedAt,
            submissionId,
            validationStatus: 'rejected'
          });

          finalizeDuplicate({
            matchId,
            participantId,
            response,
            submissionId,
            submittedPlayerText: inputValidation.normalizedText,
            turnId
          });

          submissionLatencyMetricsService.recordDuplicateLatency({
            receivedAt,
            resolvedAt: clock.now().toISOString(),
            submissionId
          });
          publishValidationResult({
            matchId,
            payload: buildRejectedEvent({
              canonicalPlayerId,
              participantId,
              responseBody: response.body,
              submissionId,
              validationStatus: response.body.validationStatus
            })
          });
          publishFeedback({ matchId, participantId, responseBody: response.body });
          return response;
        }
      }

      let result;
      try {
        result = connectionValidationService.submitConnection({
          matchId,
          participantId,
          submissionId,
          submittedCanonicalPlayerId: canonicalPlayerId ?? submittedCanonicalPlayerId,
          submittedPlayerText: inputValidation.normalizedText,
          turnId
        });
      } catch (error) {
        if (canonicalPlayerId && reservationStatus === 'pending') {
          usedPlayerReservationStore.releaseReservation({ submissionId });
        }
        throw error;
      }

      if (result.status === 202) {
        if (!result.body.serverAcceptedAt) {
          result.body.serverAcceptedAt = receivedAt;
        }
        if (canonicalPlayerId && reservationStatus === 'pending') {
          usedPlayerReservationStore.confirmReservation({ submissionId });
        }
      } else if (canonicalPlayerId && reservationStatus === 'pending') {
        usedPlayerReservationStore.releaseReservation({ submissionId });
      }

      publishFeedback({ matchId, participantId, responseBody: result.body });
      return result;
    }
  };
}
