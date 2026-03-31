/* Purpose: Serve UC-26 post-match rating outcomes with self-only visibility. */
import { ApiError } from '../../api/error-handler.js';
import {
  createPostMatchRatingOutcome
} from '../../models/matchRating/postMatchRatingOutcomeModel.js';

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError({
      errorCode: 'MATCH_RATING_OUTCOME_INVALID_REQUEST',
      message: `${fieldName} is required.`,
      status: 400
    });
  }
}

function createOutcomeResponse(outcome) {
  return {
    status: 200,
    body: {
      matchId: outcome.matchId,
      outcomeStatus: outcome.outcomeStatus,
      pendingReason: outcome.pendingReason,
      ratingDelta: outcome.ratingDelta ?? undefined,
      updatedEloRating: outcome.updatedEloRating ?? undefined,
      policyLabel: outcome.policyLabel,
      messageCode: outcome.messageCode,
      visibleScope: outcome.visibilityScope
    }
  };
}

/**
 * Create the match rating outcome query service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRatingRepository: ReturnType<import('../../repositories/matchRating/matchRatingRepository.js').createMatchRatingRepository>
 * }} options
 */
export function createMatchRatingOutcomeQueryService({
  clock,
  matchRatingRepository
}) {
  function buildForbiddenError() {
    return new ApiError({
      errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
      message: 'You are not authorized to view this match rating outcome.',
      status: 403
    });
  }

  function buildNotFoundError() {
    return new ApiError({
      errorCode: 'MATCH_RATING_OUTCOME_NOT_FOUND',
      message: 'No match rating outcome exists for the requested match.',
      status: 404
    });
  }

  function assertParticipantAccess(processingRequest, accountId) {
    if (!processingRequest) {
      return;
    }

    const participants = matchRatingRepository.listParticipantAccounts(
      processingRequest.processingRequestId
    );
    if (participants.length > 0 && !participants.includes(accountId)) {
      throw buildForbiddenError();
    }
  }

  function buildPendingOutcome({ matchId, accountId, pendingReason, messageCode, outcomeStatus }) {
    const outcome = createPostMatchRatingOutcome({
      postMatchRatingOutcomeId: matchRatingRepository.createId(),
      matchId,
      requestingAccountId: accountId,
      outcomeStatus,
      pendingReason,
      ratingDelta: null,
      updatedEloRating: null,
      policyLabel: 'none',
      messageCode,
      generatedAt: clock.now().toISOString()
    });
    return createOutcomeResponse(outcome);
  }

  return {
    getOutcome({ matchId, accountId }) {
      assertNonEmptyString(matchId, 'matchId');
      assertNonEmptyString(accountId, 'accountId');

      const processingRequest = matchRatingRepository.findProcessingRequestByMatchId(matchId);
      if (!processingRequest) {
        return buildPendingOutcome({
          matchId,
          accountId,
          pendingReason: 'processing_not_started',
          messageCode: 'RATING_PENDING',
          outcomeStatus: 'pending'
        });
      }

      assertParticipantAccess(processingRequest, accountId);

      const finalized = matchRatingRepository.getPostMatchRatingOutcome(matchId, accountId);
      if (finalized) {
        return createOutcomeResponse(finalized);
      }

      if (processingRequest.processingStatus === 'held_for_adjudication') {
        return buildPendingOutcome({
          matchId,
          accountId,
          pendingReason: 'adjudication_hold',
          messageCode: 'RATING_UNDER_REVIEW',
          outcomeStatus: 'under_adjudication'
        });
      }

      if (processingRequest.processingStatus === 'held_for_missing_rating_state') {
        return buildPendingOutcome({
          matchId,
          accountId,
          pendingReason: 'missing_rating_state',
          messageCode: 'RATING_PENDING',
          outcomeStatus: 'pending'
        });
      }

      if (processingRequest.processingStatus === 'pending_persistence') {
        return buildPendingOutcome({
          matchId,
          accountId,
          pendingReason: 'persistence_retry',
          messageCode: 'RATING_PENDING',
          outcomeStatus: 'pending'
        });
      }

      if (processingRequest.processingStatus === 'completed') {
        throw buildNotFoundError();
      }

      return buildPendingOutcome({
        matchId,
        accountId,
        pendingReason: 'processing_not_started',
        messageCode: 'RATING_PENDING',
        outcomeStatus: 'pending'
      });
    }
  };
}
