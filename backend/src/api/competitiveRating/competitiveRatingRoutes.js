/* Purpose: Expose UC-25 ensure and retrieval routes for competitive-rating availability and continuity. */
import express from 'express';

/**
 * Create the competitive-rating router.
 * @param {{
 *   competitiveRatingAccessService: ReturnType<import('../../services/competitiveRating/competitiveRatingAccessService.js').createCompetitiveRatingAccessService>,
 *   competitiveRatingEnsureService: ReturnType<import('../../services/competitiveRating/competitiveRatingEnsureService.js').createCompetitiveRatingEnsureService>,
 *   competitiveRatingReadService: ReturnType<import('../../services/competitiveRating/competitiveRatingReadService.js').createCompetitiveRatingReadService>,
 *   competitiveRatingRequestPolicy: ReturnType<import('../../services/competitiveRating/competitiveRatingRequestPolicy.js').createCompetitiveRatingRequestPolicy>
 * }} options
 */
export function createCompetitiveRatingRouter({
  competitiveRatingAccessService,
  competitiveRatingEnsureService,
  competitiveRatingReadService,
  competitiveRatingRequestPolicy
}) {
  const router = express.Router();

  router.post('/ensure', (request, response, next) => {
    try {
      const requestedContext = competitiveRatingRequestPolicy.assertRequestedContext(
        request.body?.requestedContext
      );
      const sessionContext = competitiveRatingRequestPolicy.resolveAnySession(request);

      if (sessionContext.playerType === 'guest_user') {
        const guestOutcome = competitiveRatingAccessService.buildGuestRestrictedOutcome({
          requestedContext
        });
        response.status(403).json({
          contextAccessAllowed: guestOutcome.contextAccessAllowed,
          message: guestOutcome.message,
          messageCode: guestOutcome.messageCode,
          requestedContext,
          status: 'guest_restricted'
        });
        return;
      }

      const ensureResult = competitiveRatingEnsureService.ensure({
        accountId: sessionContext.accountId,
        correlationRequestId:
          typeof request.headers['x-request-id'] === 'string'
            ? request.headers['x-request-id']
            : 'competitive-rating-ensure',
        requestedContext
      });

      if (ensureResult.status === 'temporary_unavailable') {
        response.status(503).json({
          contextAccessAllowed: ensureResult.contextAccessAllowed,
          message: ensureResult.message,
          messageCode: ensureResult.messageCode,
          rankedEntryBlocked: ensureResult.rankedEntryBlocked,
          reason: ensureResult.reason,
          requestedContext,
          retryable: true,
          status: 'temporary_unavailable'
        });
        return;
      }

      response.status(ensureResult.status === 'baseline_created' ? 201 : 200).json({
        contextAccessAllowed: ensureResult.contextAccessAllowed,
        eloRating: ensureResult.eloRating,
        initializedAt: ensureResult.initializedAt,
        messageCode: ensureResult.messageCode,
        requestedContext,
        status: ensureResult.status
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/', (request, response, next) => {
    try {
      const sessionContext = competitiveRatingRequestPolicy.resolveRegisteredSession(request);
      const readResult = competitiveRatingReadService.getCurrentRating({
        accountId: sessionContext.accountId,
        correlationRequestId:
          typeof request.headers['x-request-id'] === 'string'
            ? request.headers['x-request-id']
            : 'competitive-rating-read'
      });

      if (readResult.status === 'not_initialized') {
        response.status(409).json({
          errorCode: 'COMPETITIVE_RATING_NOT_INITIALIZED',
          message: 'No competitive rating has been initialized for this account yet.',
          nextAction: 'call_ensure'
        });
        return;
      }

      if (readResult.status === 'temporary_unavailable') {
        response.status(503).json({
          errorCode: readResult.errorCode,
          message: readResult.message,
          reason: readResult.reason,
          retryable: readResult.retryable
        });
        return;
      }

      response.status(200).json({
        eloRating: readResult.eloRating,
        initializedAt: readResult.initializedAt,
        lastRetrievedAt: readResult.lastRetrievedAt,
        visibleContexts: readResult.visibleContexts
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
