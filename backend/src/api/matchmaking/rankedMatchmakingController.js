/* Purpose: Handle UC-28 ranked queue entry, status, and leave HTTP actions. */

/**
 * Create ranked matchmaking request handlers.
 * @param {{
 *   rankedMatchmakingQueueService: ReturnType<import('../../services/matchmaking/rankedMatchmakingQueueService.js').createRankedMatchmakingQueueService>,
 *   rankedMatchmakingRequestPolicy: ReturnType<import('../../services/matchmaking/rankedMatchmakingRequestPolicy.js').createRankedMatchmakingRequestPolicy>,
 *   rankedMatchmakingStatusMapper: ReturnType<import('../../services/matchmaking/rankedMatchmakingStatusMapper.js').createRankedMatchmakingStatusMapper>
 * }} options
 */
export function createRankedMatchmakingController({
  rankedMatchmakingQueueService,
  rankedMatchmakingRequestPolicy,
  rankedMatchmakingStatusMapper
}) {
  function readStatusPayload(requestId) {
    const request = rankedMatchmakingQueueService.getRequest(requestId);
    if (!request) {
      return null;
    }

    const artifacts = rankedMatchmakingQueueService.getRequestArtifacts(requestId);
    return rankedMatchmakingStatusMapper.toStatusPayload({
      latestCandidateSet: artifacts.latestCandidateSet,
      latestNotification: artifacts.latestNotification,
      request,
      searchPolicy: artifacts.searchPolicy
    });
  }

  return {
    deleteRequest(request, response, next) {
      try {
        const existingRequest = rankedMatchmakingQueueService.getRequest(request.params.requestId);
        if (!existingRequest) {
          response.status(404).json({
            errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
            message: 'The ranked matchmaking request could not be found.'
          });
          return;
        }

        rankedMatchmakingRequestPolicy.resolveOwnedRequestSession(request, existingRequest);
        rankedMatchmakingQueueService.closeRequest({
          requestId: existingRequest.requestId
        });
        response.status(204).end();
      } catch (error) {
        next(error);
      }
    },
    getRequestStatus(request, response, next) {
      try {
        const existingRequest = rankedMatchmakingQueueService.getRequest(request.params.requestId);
        if (!existingRequest) {
          response.status(404).json({
            errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
            message: 'The ranked matchmaking request could not be found.'
          });
          return;
        }

        rankedMatchmakingRequestPolicy.resolveOwnedRequestSession(request, existingRequest);
        rankedMatchmakingQueueService.refreshRequest(existingRequest.requestId);

        const payload = readStatusPayload(existingRequest.requestId);
        response.status(200).json(payload);
      } catch (error) {
        next(error);
      }
    },
    postRequest(request, response, next) {
      try {
        const entryOutcome = rankedMatchmakingRequestPolicy.evaluateRankedEntry(request);
        if (!entryOutcome.allowed) {
          response.status(entryOutcome.status).json(entryOutcome.body);
          return;
        }

        const queueOutcome = rankedMatchmakingQueueService.enterQueue({
          accountId: entryOutcome.session.accountId
        });
        const statusPayload = readStatusPayload(queueOutcome.request.requestId);

        response
          .status(queueOutcome.duplicated ? 200 : 202)
          .json(
            rankedMatchmakingStatusMapper.toQueueEntryAccepted({
              request: queueOutcome.request,
              searchPolicy: rankedMatchmakingQueueService.getRequestArtifacts(
                queueOutcome.request.requestId
              ).searchPolicy,
              ...statusPayload
            })
          );
      } catch (error) {
        next(error);
      }
    }
  };
}
