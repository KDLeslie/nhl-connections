/* Purpose: Serve UC-027 match-scoped participant-rating responses with restricted-display, retry, and alignment semantics. */
import {
  createMatchParticipantRatingRetrievalAttempt
} from '../../models/matchParticipantRatings/matchParticipantRatingRetrievalAttemptModel.js';
import {
  createMatchParticipantRatingViewRequest
} from '../../models/matchParticipantRatings/matchParticipantRatingViewRequestModel.js';

function toAttemptType(source) {
  switch (source) {
    case 'auto_retry':
      return 'auto_retry';
    case 'manual_retry':
      return 'manual_retry';
    case 'reconnect_reload':
      return 'reconnect_reload';
    default:
      return 'initial';
  }
}

/**
 * Create one backend query service for match participant ratings.
 * @param {{
 *   clock: { now: () => Date },
 *   operationalEventService: ReturnType<import('./matchParticipantRatingsOperationalEventService.js').createMatchParticipantRatingsOperationalEventService>,
 *   repository: ReturnType<import('../../repositories/matchParticipantRatings/matchParticipantRatingsRepository.js').createMatchParticipantRatingsRepository>,
 *   responseMapper: ReturnType<import('./matchParticipantRatingsResponseMapper.js').createMatchParticipantRatingsResponseMapper>,
 *   retryService: ReturnType<import('./matchParticipantRatingsRetryService.js').createMatchParticipantRatingsRetryService>,
 *   visibilityPolicyService: ReturnType<import('./matchParticipantRatingsVisibilityPolicyService.js').createMatchParticipantRatingsVisibilityPolicyService>
 * }} options
 */
export function createMatchParticipantRatingsQueryService({
  clock,
  operationalEventService,
  repository,
  responseMapper,
  retryService,
  visibilityPolicyService
}) {
  function recordRemovedParticipants({
    currentParticipantIds,
    latestPanelState,
    matchId,
    requestId
  }) {
    if (!latestPanelState) {
      return;
    }

    const currentParticipantIdSet = new Set(currentParticipantIds);
    latestPanelState.participantIds
      .filter((participantId) => !currentParticipantIdSet.has(participantId))
      .forEach((participantId) => {
        operationalEventService.recordEvent({
          affectedParticipantId: participantId,
          eventType: 'participant_alignment_suppressed',
          matchId,
          metadata: {
            reason: 'departed_participant_removed'
          },
          requestId
        });
      });
  }

  function createAttempt({
    attemptStatus,
    attemptType,
    nextAutoRetrySeconds = null,
    requestId,
    retrySequenceNumber = null,
    startedAt
  }) {
    return createMatchParticipantRatingRetrievalAttempt({
      attemptStatus,
      attemptType,
      nextRetryDueAt:
        typeof nextAutoRetrySeconds === 'number'
          ? new Date(Date.parse(startedAt) + nextAutoRetrySeconds * 1000).toISOString()
          : null,
      requestId,
      resolvedAt: startedAt,
      retrySequenceNumber,
      retryable: attemptStatus !== 'succeeded',
      startedAt
    });
  }

  return {
    async getParticipantRatings({
      matchId,
      participantId,
      phase,
      source,
      sessionContext
    }) {
      const requestedAt = clock.now().toISOString();
      const viewerKey = repository.normalizeViewerKey({
        matchId,
        participantId
      });
      const matchContext = repository.getCurrentMatchContext(matchId);
      const requestRecordBase = {
        matchId,
        matchMode: matchContext.matchMode,
        matchPhase: phase,
        privacyRestricted: matchContext.privacyRestricted,
        requestingParticipantId: participantId,
        requestingRole: sessionContext.playerType,
        requestSource: source,
        requestedAt
      };
      const configuredFailure = await repository.consumeConfiguredRequestFailure(matchId);

      if (configuredFailure) {
        const requestRecord = repository.saveRequest(
          createMatchParticipantRatingViewRequest({
            ...requestRecordBase,
            requestOutcome: 'temporary_unavailable'
          })
        );
        const retryPlan = retryService.scheduleNextRetry(viewerKey);

        repository.saveAttempt(
          createAttempt({
            attemptStatus: 'failed_temporary',
            attemptType: toAttemptType(source),
            nextAutoRetrySeconds: retryPlan.nextAutoRetrySeconds,
            requestId: requestRecord.requestId,
            retrySequenceNumber: retryPlan.retrySequence,
            startedAt: requestedAt
          })
        );
        repository.savePanelState({
          panelState: responseMapper.createTemporarilyUnavailablePanelState({
            requestId: requestRecord.requestId,
            updatedAt: requestedAt
          }),
          viewerKey
        });
        operationalEventService.recordEvent({
          eventType: 'rating_retrieval_temporarily_unavailable',
          matchId,
          metadata: {
            reason: configuredFailure.reason,
            source
          },
          requestId: requestRecord.requestId
        });

        return {
          body: responseMapper.toTemporaryUnavailablePayload({
            matchId,
            nextAutoRetrySeconds: retryPlan.nextAutoRetrySeconds,
            phase
          }),
          status: 503
        };
      }

      const requestRecord = repository.saveRequest(
        createMatchParticipantRatingViewRequest({
          ...requestRecordBase,
          requestOutcome: 'success'
        })
      );
      const rosterParticipants = await repository.listRosterParticipants(matchId);
      const latestPanelState = repository.getLatestPanelState(viewerKey);
      const currentParticipantIds = rosterParticipants.map((participant) => participant.participantId);
      recordRemovedParticipants({
        currentParticipantIds,
        latestPanelState,
        matchId,
        requestId: requestRecord.requestId
      });

      const policyEvaluation = visibilityPolicyService.evaluate({
        matchMode: matchContext.matchMode,
        privacyRestricted: matchContext.privacyRestricted,
        requestId: requestRecord.requestId
      });
      const unavailableParticipantIds = repository.getTemporarilyUnavailableParticipantIds(matchId);
      const participantViews = rosterParticipants.map((participant) =>
        responseMapper.mapParticipantView({
          generatedAt: requestedAt,
          participant,
          policyEvaluation,
          ratingRecord: repository.loadRatingRecord({
            accountId: participant.accountId,
            guestSessionId:
              sessionContext.playerType === 'guest_user' &&
              participant.participantId === participantId
                ? participant.guestSessionId
                : null
          }),
          requestId: requestRecord.requestId,
          unavailableAt: unavailableParticipantIds.has(participant.participantId) ? requestedAt : null
        })
      );
      const availableParticipantCount = participantViews.filter(
        (participantView) => participantView.ratingState !== 'temporarily_unavailable'
      ).length;

      if (availableParticipantCount === 0 && participantViews.length > 0) {
        const retryPlan = retryService.scheduleNextRetry(viewerKey);
        repository.saveAttempt(
          createAttempt({
            attemptStatus: 'failed_temporary',
            attemptType: toAttemptType(source),
            nextAutoRetrySeconds: retryPlan.nextAutoRetrySeconds,
            requestId: requestRecord.requestId,
            retrySequenceNumber: retryPlan.retrySequence,
            startedAt: requestedAt
          })
        );
        repository.savePanelState({
          panelState: responseMapper.createTemporarilyUnavailablePanelState({
            requestId: requestRecord.requestId,
            updatedAt: requestedAt
          }),
          viewerKey
        });
        operationalEventService.recordEvent({
          eventType: 'rating_retrieval_temporarily_unavailable',
          matchId,
          metadata: {
            participantIds: participantViews.map((participantView) => participantView.participantId),
            source
          },
          requestId: requestRecord.requestId
        });

        return {
          body: responseMapper.toTemporaryUnavailablePayload({
            matchId,
            nextAutoRetrySeconds: retryPlan.nextAutoRetrySeconds,
            phase
          }),
          status: 503
        };
      }

      if (availableParticipantCount < participantViews.length) {
        const retryPlan = retryService.scheduleNextRetry(viewerKey);
        repository.saveAttempt(
          createAttempt({
            attemptStatus: 'partially_succeeded',
            attemptType: toAttemptType(source),
            nextAutoRetrySeconds: retryPlan.nextAutoRetrySeconds,
            requestId: requestRecord.requestId,
            retrySequenceNumber: retryPlan.retrySequence,
            startedAt: requestedAt
          })
        );
        repository.savePanelState({
          panelState: responseMapper.createPartialSuccessPanelState({
            participantIds: currentParticipantIds,
            requestId: requestRecord.requestId,
            updatedAt: requestedAt
          }),
          viewerKey
        });
        operationalEventService.recordEvent({
          eventType: 'rating_retrieval_temporarily_unavailable',
          matchId,
          metadata: {
            unavailableParticipantIds: participantViews
              .filter((participantView) => participantView.ratingState === 'temporarily_unavailable')
              .map((participantView) => participantView.participantId),
            source
          },
          requestId: requestRecord.requestId
        });

        return {
          body: responseMapper.toPartialSuccessPayload({
            generatedAt: requestedAt,
            matchId,
            nextAutoRetrySeconds: retryPlan.nextAutoRetrySeconds,
            participants: participantViews,
            phase,
            policyEvaluation
          }),
          status: 206
        };
      }

      retryService.clearFailureSequence(viewerKey);
      repository.saveAttempt(
        createAttempt({
          attemptStatus: 'succeeded',
          attemptType: toAttemptType(source),
          requestId: requestRecord.requestId,
          startedAt: requestedAt
        })
      );
      repository.savePanelState({
        panelState: responseMapper.createLoadedPanelState({
          participantIds: currentParticipantIds,
          requestId: requestRecord.requestId,
          updatedAt: requestedAt
        }),
        viewerKey
      });

      return {
        body: responseMapper.toLoadedPayload({
          generatedAt: requestedAt,
          matchId,
          participants: participantViews,
          phase,
          policyEvaluation
        }),
        status: 200
      };
    }
  };
}
