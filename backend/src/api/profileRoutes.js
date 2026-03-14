/* Purpose: Expose the UC-04 profile summary and full-history endpoints with explicit session handling. */
import express from 'express';

/**
 * Create the profile router.
 * @param {{
 *   profileErrorStateService: ReturnType<import('../services/profileErrorStateService.js').createProfileErrorStateService>,
 *   profileSessionValidationService: ReturnType<import('../services/profileSessionValidationService.js').createProfileSessionValidationService>,
 *   profileSummaryService: ReturnType<import('../services/profileSummaryService.js').createProfileSummaryService>
 * }} options
 */
export function createProfileRouter({
  profileErrorStateService,
  profileSessionValidationService,
  profileSummaryService
}) {
  const router = express.Router();

  // UC-04 / SC-04 / AT-04 traceability: this snapshot route covers AT-04-01 through AT-04-08,
  // including the invalid-session and post-expiry refresh denial variants.
  router.get('/summary', (request, response, next) => {
    try {
      const sessionContext = profileSessionValidationService.validateSummaryRequest(request);
      const result = profileSummaryService.getSummary(sessionContext);

      if (result.status === 'failed') {
        response.status(503).json(profileErrorStateService.buildUnavailableResponse(result.message));
        return;
      }

      if (result.status === 'partial') {
        response.status(206).json(result.summary);
        return;
      }

      response.status(200).json(result.summary);
    } catch (error) {
      next(error);
    }
  });

  // UC-04 / SC-04 / AT-04 traceability: this history route covers registered full-history access
  // and the guest-forbidden behavior linked to AT-04-01 and FR-011.
  router.get('/history', (request, response, next) => {
    try {
      const sessionContext = profileSessionValidationService.validateHistoryRequest(request);

      if (sessionContext.playerType === 'guest_user') {
        response.status(403).json(profileErrorStateService.buildHistoryForbiddenResponse());
        return;
      }

      response.status(200).json(profileSummaryService.getFullHistory(sessionContext));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
