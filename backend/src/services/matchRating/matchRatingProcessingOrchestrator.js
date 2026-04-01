/* Purpose: Orchestrate UC-26 match rating processing from authoritative results. */
import { ApiError } from '../../api/error-handler.js';
import {
  createMatchRatingProcessingRequest,
  MATCH_RATING_MATCH_STATUS,
  MATCH_RATING_PROCESSING_STATUS
} from '../../models/matchRating/matchRatingProcessingRequestModel.js';
import {
  createMatchRatingPersistenceAttempt
} from '../../models/matchRating/matchRatingPersistenceAttemptModel.js';
import {
  createPostMatchRatingOutcome
} from '../../models/matchRating/postMatchRatingOutcomeModel.js';

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError({
      errorCode: 'MATCH_RATING_PROCESSING_INVALID_REQUEST',
      message: `${fieldName} is required.`,
      status: 400
    });
  }
}

function assertParticipantAccounts(value) {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new ApiError({
      errorCode: 'MATCH_RATING_PROCESSING_INVALID_PARTICIPANTS',
      message: 'participants must be an array of exactly 2 account ids.',
      status: 400
    });
  }

  return value.map((entry) => {
    const accountId = String(entry ?? '').trim();
    if (!accountId) {
      throw new ApiError({
        errorCode: 'MATCH_RATING_PROCESSING_INVALID_PARTICIPANTS',
        message: 'participants entries must be non-empty strings.',
        status: 400
      });
    }
    return accountId;
  });
}

/**
 * Create the match rating processing orchestrator.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRatingComputationService: ReturnType<import('./matchRatingComputationService.js').createMatchRatingComputationService>,
 *   matchRatingHoldService: ReturnType<import('./matchRatingHoldService.js').createMatchRatingHoldService>,
 *   matchRatingOperationalEventService: ReturnType<import('./matchRatingOperationalEventService.js').createMatchRatingOperationalEventService>,
 *   matchRatingRepository: ReturnType<import('../../repositories/matchRating/matchRatingRepository.js').createMatchRatingRepository>,
 *   matchRatingReconciliationService: ReturnType<import('./matchRatingReconciliationService.js').createMatchRatingReconciliationService>,
 *   participantRatingStateService: ReturnType<import('./participantRatingStateService.js').createParticipantRatingStateService>
 * }} options
 */
export function createMatchRatingProcessingOrchestrator({
  clock,
  matchRatingComputationService,
  matchRatingHoldService,
  matchRatingOperationalEventService,
  matchRatingRepository,
  matchRatingReconciliationService,
  participantRatingStateService
}) {
  function mapPendingResponse(matchId, processingStatus, pendingParticipantCount = 2) {
    if (processingStatus === 'held_for_adjudication') {
      return {
        status: 202,
        body: {
          matchId,
          processingStatus,
          messageCode: 'RATING_UNDER_REVIEW'
        }
      };
    }

    if (processingStatus === 'held_for_missing_rating_state') {
      return {
        status: 202,
        body: {
          matchId,
          processingStatus,
          messageCode: 'RATING_PENDING',
          retryable: false
        }
      };
    }

    return {
      status: 202,
      body: {
        matchId,
        processingStatus,
        pendingParticipantCount,
        messageCode: 'RATING_PENDING'
      }
    };
  }

  return {
    async processFinalizedResult({ matchId, payload }) {
      assertNonEmptyString(matchId, 'matchId');
      assertNonEmptyString(payload?.authoritativeResultId, 'authoritativeResultId');
      const resultStatus = payload?.resultStatus;
      if (!MATCH_RATING_MATCH_STATUS.includes(resultStatus)) {
        throw new ApiError({
          errorCode: 'MATCH_RATING_PROCESSING_INVALID_STATUS',
          message: 'resultStatus must be finalized_valid, invalidated, or under_adjudication.',
          status: 400
        });
      }

      const participants = assertParticipantAccounts(payload?.participants);
      const existing = matchRatingRepository.findProcessingRequestByMatchId(matchId);
      if (existing && existing.processingStatus === 'completed') {
        if (resultStatus !== 'finalized_valid') {
          matchRatingHoldService.applyAdjudicationHold({
            matchId,
            processingRequestId: existing.processingRequestId
          });
          return mapPendingResponse(matchId, 'held_for_adjudication');
        }

        return {
          status: 200,
          body: {
            matchId,
            processingStatus: 'completed',
            processedParticipantCount: 2,
            finalizedAt: existing.completedAt ?? existing.triggeredAt
          }
        };
      }

      const requestRecord = existing ?? (() => {
        const triggeredAt = clock.now().toISOString();
        const request = createMatchRatingProcessingRequest({
          processingRequestId: matchRatingRepository.createId(),
          matchId,
          authoritativeResultId: payload.authoritativeResultId,
          participantCount: 2,
          matchStatusAtStart: resultStatus,
          processingStatus: MATCH_RATING_PROCESSING_STATUS[0],
          triggeredAt
        });
        matchRatingRepository.createProcessingRequest(request);
        matchRatingRepository.saveParticipantAccounts(request.processingRequestId, participants);
        return request;
      })();

      if (resultStatus !== 'finalized_valid') {
        if (existing) {
          matchRatingHoldService.applyAdjudicationHold({
            matchId,
            processingRequestId: requestRecord.processingRequestId
          });
        } else {
          matchRatingRepository.updateProcessingRequest(requestRecord.processingRequestId, (current) => ({
            ...current,
            processingStatus: 'held_for_adjudication'
          }));
        }
        matchRatingOperationalEventService.recordEvent({
          correlationProcessingRequestId: requestRecord.processingRequestId,
          eventType: 'adjudication_hold_started',
          matchId,
          metadata: {
            resultStatus
          }
        });
        return mapPendingResponse(matchId, 'held_for_adjudication');
      }

      const persistComputations = ({ computations }) => {
        const persistedAt = clock.now().toISOString();
        let pendingParticipantCount = 0;
        computations.forEach((computation) => {
          const alreadyApplied = matchRatingRepository.hasAppliedRating(
            matchId,
            computation.participantAccountId
          );
          let persistedProfile = null;
          if (alreadyApplied) {
            persistedProfile = matchRatingRepository.readCurrentRating(computation.participantAccountId);
            matchRatingOperationalEventService.recordEvent({
              correlationProcessingRequestId: requestRecord.processingRequestId,
              eventType: 'duplicate_application_suppressed',
              matchId,
              metadata: {
                ratingDeltaComputationId: computation.ratingDeltaComputationId
              },
              participantAccountId: computation.participantAccountId
            });
          } else {
            try {
              persistedProfile = matchRatingRepository.applyRatingUpdate({
                accountId: computation.participantAccountId,
                matchId,
                nextEloRating: computation.postMatchEloRating
              });
          } catch {
              pendingParticipantCount += 1;
              matchRatingRepository.savePersistenceAttempt(
                createMatchRatingPersistenceAttempt({
                  persistenceAttemptId: matchRatingRepository.createId(),
                  ratingDeltaComputationId: computation.ratingDeltaComputationId,
                  attemptNumber: 1,
                  attemptStatus: 'failed_retryable',
                  attemptedAt: persistedAt
                })
              );
              matchRatingReconciliationService.recordFailure({
                processingRequestId: requestRecord.processingRequestId,
                participantAccountId: computation.participantAccountId,
                matchId
              });
              return;
            }
          }

          matchRatingRepository.savePersistenceAttempt(
            createMatchRatingPersistenceAttempt({
              persistenceAttemptId: matchRatingRepository.createId(),
              ratingDeltaComputationId: computation.ratingDeltaComputationId,
              attemptNumber: 1,
              attemptStatus: 'persisted',
              attemptedAt: persistedAt,
              resolvedAt: persistedAt
            })
          );

          if (persistedProfile) {
            matchRatingReconciliationService.markResolved({
              processingRequestId: requestRecord.processingRequestId,
              participantAccountId: computation.participantAccountId
            });
            matchRatingRepository.savePostMatchRatingOutcome(
              createPostMatchRatingOutcome({
                postMatchRatingOutcomeId: matchRatingRepository.createId(),
                matchId,
                requestingAccountId: computation.participantAccountId,
                outcomeStatus: 'finalized',
                pendingReason: 'none',
                ratingDelta: computation.ratingDelta,
                updatedEloRating: persistedProfile.eloRating,
                policyLabel: computation.appliedPolicyType,
                messageCode: 'NONE',
                generatedAt: persistedAt
              })
            );
          }
        });

        if (pendingParticipantCount > 0) {
          matchRatingRepository.updateProcessingRequest(requestRecord.processingRequestId, (current) => ({
            ...current,
            processingStatus: 'pending_persistence'
          }));

          return mapPendingResponse(matchId, 'pending_persistence', pendingParticipantCount);
        }

        const completedAt = clock.now().toISOString();
        matchRatingRepository.updateProcessingRequest(requestRecord.processingRequestId, (current) => ({
          ...current,
          processingStatus: 'completed',
          completedAt
        }));

        return {
          status: 200,
          body: {
            matchId,
            processingStatus: 'completed',
            processedParticipantCount: computations.length,
            finalizedAt: completedAt
          }
        };
      };

      if (existing && existing.processingStatus === 'pending_persistence') {
        const computations = matchRatingRepository.listRatingDeltaComputations(
          requestRecord.processingRequestId
        );
        if (computations.length > 0) {
          return persistComputations({ computations });
        }
      }

      const evaluation = participantRatingStateService.evaluateParticipantStates({
        processingRequestId: requestRecord.processingRequestId,
        participantAccountIds: participants
      });

      if (evaluation.hasMissing) {
        matchRatingRepository.updateProcessingRequest(requestRecord.processingRequestId, (current) => ({
          ...current,
          processingStatus: 'held_for_missing_rating_state'
        }));
        matchRatingOperationalEventService.recordEvent({
          correlationProcessingRequestId: requestRecord.processingRequestId,
          eventType: 'missing_rating_state_hold',
          matchId,
          metadata: {
            missingParticipants: evaluation.states
              .filter((state) => state.stateAvailability !== 'available')
              .map((state) => state.participantAccountId)
          }
        });
        return mapPendingResponse(matchId, 'held_for_missing_rating_state');
      }

      const computations = matchRatingComputationService.compute({
        participantStates: evaluation.states,
        processingRequestId: requestRecord.processingRequestId,
        winnerAccountId: payload?.winnerAccountId ?? null
      });

      computations.forEach((computation) => {
        matchRatingRepository.saveRatingDeltaComputation(computation);
      });
      return persistComputations({ computations });
    }
  };
}
