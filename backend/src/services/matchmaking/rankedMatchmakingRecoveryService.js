/* Purpose: Recover ranked queue requests after assignment creation failure or abandonment for UC-28. */
import { randomUUID } from 'node:crypto';
import {
  createMatchAssignmentAttempt,
  MATCH_ASSIGNMENT_ATTEMPT_STATE,
  MATCH_ASSIGNMENT_FAILURE_REASON
} from '../../models/matchmaking/matchAssignmentAttemptModel.js';
import {
  createMatchmakingNotification,
  mapNotificationTypeToEventType,
  MATCHMAKING_NOTIFICATION_TYPE
} from '../../models/matchmaking/matchmakingNotificationModel.js';
import {
  createMatchmakingOperationalEvent,
  MATCHMAKING_OPERATIONAL_EVENT_TYPE
} from '../../models/matchmaking/matchmakingOperationalEventModel.js';
import {
  RANKED_MATCHMAKING_REQUEST_STATUS
} from '../../models/matchmaking/rankedMatchmakingRequestModel.js';

function createSearchingStateFromBandLevel(activeBandLevel) {
  return Number(activeBandLevel) > 0
    ? RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND
    : RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND;
}

/**
 * Create ranked matchmaking recovery helpers.
 * @param {{
 *   rankedMatchmakingEventPublisher: ReturnType<import('../../realtime/matchmaking/rankedMatchmakingEventPublisher.js').createRankedMatchmakingEventPublisher>,
 *   rankedMatchmakingRepository: ReturnType<import('../../repositories/matchmaking/rankedMatchmakingRepository.js').createRankedMatchmakingRepository>,
 *   rankedMatchmakingTelemetryService: ReturnType<import('./rankedMatchmakingTelemetryService.js').createRankedMatchmakingTelemetryService>
 * }} options
 */
export function createRankedMatchmakingRecoveryService({
  rankedMatchmakingEventPublisher,
  rankedMatchmakingRepository,
  rankedMatchmakingTelemetryService,
  rankedMatchmakingMatchService = null
}) {
  let matchService = rankedMatchmakingMatchService;

  function publishNotification(notification, playerId) {
    const recoveryFields =
      notification.notificationType === MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY ||
      notification.notificationType === MATCHMAKING_NOTIFICATION_TYPE.REQUEUED_AFTER_FAILURE
        ? {
            preservedWaitProgress: true,
            timeoutWindowReset: false
          }
        : {};

    rankedMatchmakingEventPublisher.publish({
      eventType: mapNotificationTypeToEventType(notification.notificationType),
      payload: {
        matchId: notification.matchId,
        messageCode: notification.messageCode,
        occurredAt: notification.occurredAt,
        participantId: notification.participantId ?? null,
        requestId: notification.requestId,
        waitProgressSeconds: notification.waitProgressSeconds,
        ...recoveryFields
      },
      playerId,
      requestId: notification.requestId
    });
  }

  function recordNotification({
    notificationType,
    occurredAt,
    request,
    waitProgressSeconds = null
  }) {
    const notification = createMatchmakingNotification({
      matchId: request.matchId,
      notificationId: randomUUID(),
      notificationType,
      occurredAt,
      requestId: request.requestId,
      waitProgressSeconds
    });

    rankedMatchmakingRepository.recordNotification({
      ...notification,
      participantId: request.participantId ?? null
    });
    publishNotification({
      ...notification,
      participantId: request.participantId ?? null
    }, request.playerId);
    return notification;
  }

  function recordAbandonmentEvent({ occurredAt, reason, request, relatedOpponentRequestId }) {
    rankedMatchmakingRepository.recordOperationalEvent(
      createMatchmakingOperationalEvent({
        eventId: randomUUID(),
        eventType: MATCHMAKING_OPERATIONAL_EVENT_TYPE.ASSIGNMENT_ABANDONED,
        metadata: {
          reason
        },
        occurredAt,
        relatedOpponentRequestId,
        requestId: request.requestId
      })
    );
  }

  return {
    createAttempt({ request, selectedAt, selectedOpponentRequestId }) {
      return rankedMatchmakingRepository.createAssignmentAttempt(
        createMatchAssignmentAttempt({
          assignmentAttemptId: randomUUID(),
          attemptState: MATCH_ASSIGNMENT_ATTEMPT_STATE.READY_FOR_CREATION,
          opponentRequestId: selectedOpponentRequestId,
          requestId: request.requestId,
          selectedAt
        })
      );
    },
    recoverFromCreationFailure({ attemptId, occurredAt, request, opponentRequest }) {
      const waitProgressSeconds = Math.max(
        0,
        Math.floor(
          (new Date(occurredAt).getTime() - new Date(request.enteredQueueAt).getTime()) / 1000
        )
      );
      const opponentWaitProgressSeconds = Math.max(
        0,
        Math.floor(
          (new Date(occurredAt).getTime() - new Date(opponentRequest.enteredQueueAt).getTime()) / 1000
        )
      );

      rankedMatchmakingRepository.updateAssignmentAttempt(attemptId, (attempt) => ({
        ...attempt,
        attemptState: MATCH_ASSIGNMENT_ATTEMPT_STATE.CREATION_FAILED,
        failureReason: MATCH_ASSIGNMENT_FAILURE_REASON.SESSION_CREATION_FAILURE,
        resolvedAt: occurredAt,
        waitProgressPreserved: true
      }));
      rankedMatchmakingRepository.releaseReservedPlayers(attemptId);

      const recoveredRequest = rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
        ...current,
        lastStateChangedAt: occurredAt,
        searchState: RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE,
        waitProgressSeconds
      }));
      const recoveredOpponentRequest = rankedMatchmakingRepository.updateRequest(
        opponentRequest.requestId,
        (current) => ({
          ...current,
          lastStateChangedAt: occurredAt,
          searchState: RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE,
          waitProgressSeconds: opponentWaitProgressSeconds
        })
      );

      recordNotification({
        notificationType: MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY,
        occurredAt,
        request: recoveredRequest,
        waitProgressSeconds
      });
      recordNotification({
        notificationType: MATCHMAKING_NOTIFICATION_TYPE.REQUEUED_AFTER_FAILURE,
        occurredAt,
        request: recoveredRequest,
        waitProgressSeconds
      });
      recordNotification({
        notificationType: MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY,
        occurredAt,
        request: recoveredOpponentRequest,
        waitProgressSeconds: opponentWaitProgressSeconds
      });
      recordNotification({
        notificationType: MATCHMAKING_NOTIFICATION_TYPE.REQUEUED_AFTER_FAILURE,
        occurredAt,
        request: recoveredOpponentRequest,
        waitProgressSeconds: opponentWaitProgressSeconds
      });

      rankedMatchmakingRepository.recordOperationalEvent(
        createMatchmakingOperationalEvent({
          eventId: randomUUID(),
          eventType: MATCHMAKING_OPERATIONAL_EVENT_TYPE.ASSIGNMENT_CREATION_FAILED,
          metadata: {
            preservedWaitProgress: true,
            timeoutWindowReset: false
          },
          occurredAt,
          relatedOpponentRequestId: recoveredOpponentRequest.requestId,
          requestId: recoveredRequest.requestId
        })
      );
      rankedMatchmakingRepository.recordOperationalEvent(
        createMatchmakingOperationalEvent({
          eventId: randomUUID(),
          eventType: MATCHMAKING_OPERATIONAL_EVENT_TYPE.ASSIGNMENT_CREATION_FAILED,
          metadata: {
            preservedWaitProgress: true,
            timeoutWindowReset: false
          },
          occurredAt,
          relatedOpponentRequestId: recoveredRequest.requestId,
          requestId: recoveredOpponentRequest.requestId
        })
      );

      rankedMatchmakingTelemetryService.recordCreationRecovery({
        attemptId,
        requestId: recoveredRequest.requestId,
        relatedOpponentRequestId: recoveredOpponentRequest.requestId
      });

      return {
        recoveredOpponentRequest,
        recoveredRequest
      };
    },
    resolveSuccessfulAssignment({ attemptId, matchId, occurredAt, request, opponentRequest }) {
      const matchAssignment = matchService?.ensureMatch({
        matchId,
        playerIds: [request.playerId, opponentRequest.playerId]
      });

      if (matchService && !matchAssignment) {
        return this.recoverFromCreationFailure({
          attemptId,
          occurredAt,
          opponentRequest,
          request
        });
      }

      rankedMatchmakingRepository.updateAssignmentAttempt(attemptId, (attempt) => ({
        ...attempt,
        attemptState: MATCH_ASSIGNMENT_ATTEMPT_STATE.MATCH_CREATED,
        matchId,
        resolvedAt: occurredAt
      }));
      rankedMatchmakingRepository.releaseReservedPlayers(attemptId);

      const matchedRequest = rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
        ...current,
        lastStateChangedAt: occurredAt,
        matchId,
        participantId:
          matchAssignment?.participantIdByPlayerId?.[current.playerId] ??
          current.participantId ??
          null,
        searchState: RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED,
        waitProgressSeconds: Math.max(
          current.waitProgressSeconds,
          Math.floor((new Date(occurredAt).getTime() - new Date(current.enteredQueueAt).getTime()) / 1000)
        )
      }));
      const matchedOpponentRequest = rankedMatchmakingRepository.updateRequest(
        opponentRequest.requestId,
        (current) => ({
          ...current,
          lastStateChangedAt: occurredAt,
          matchId,
          participantId:
            matchAssignment?.participantIdByPlayerId?.[current.playerId] ??
            current.participantId ??
            null,
          searchState: RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED,
          waitProgressSeconds: Math.max(
            current.waitProgressSeconds,
            Math.floor((new Date(occurredAt).getTime() - new Date(current.enteredQueueAt).getTime()) / 1000)
          )
        })
      );

      recordNotification({
        notificationType: MATCHMAKING_NOTIFICATION_TYPE.MATCHED,
        occurredAt,
        request: matchedRequest
      });
      recordNotification({
        notificationType: MATCHMAKING_NOTIFICATION_TYPE.MATCHED,
        occurredAt,
        request: matchedOpponentRequest
      });

      return {
        matchedOpponentRequest,
        matchedRequest
      };
    },
    setMatchAssignmentService(service) {
      matchService = service ?? null;
    },
    suppressDuplicateAssignment({ occurredAt, request, opponentRequest }) {
      rankedMatchmakingRepository.recordOperationalEvent(
        createMatchmakingOperationalEvent({
          eventId: randomUUID(),
          eventType: MATCHMAKING_OPERATIONAL_EVENT_TYPE.DUPLICATE_ASSIGNMENT_PREVENTED,
          metadata: {
            reason: MATCH_ASSIGNMENT_FAILURE_REASON.DUPLICATE_ASSIGNMENT_SUPPRESSED
          },
          occurredAt,
          relatedOpponentRequestId: opponentRequest.requestId,
          requestId: request.requestId
        })
      );

      rankedMatchmakingTelemetryService.recordDuplicateSuppression({
        requestId: request.requestId,
        relatedOpponentRequestId: opponentRequest.requestId
      });
    },
    abandonAssignment({
      activeBandLevel,
      attemptId,
      occurredAt,
      reason,
      request,
      opponentRequest
    }) {
      rankedMatchmakingRepository.updateAssignmentAttempt(attemptId, (attempt) => ({
        ...attempt,
        attemptState: MATCH_ASSIGNMENT_ATTEMPT_STATE.ABANDONED,
        failureReason: reason,
        resolvedAt: occurredAt
      }));
      rankedMatchmakingRepository.releaseReservedPlayers(attemptId);

      const searchingState = createSearchingStateFromBandLevel(activeBandLevel);

      rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
        ...current,
        lastStateChangedAt: occurredAt,
        searchState: searchingState
      }));
      rankedMatchmakingRepository.updateRequest(opponentRequest.requestId, (current) => ({
        ...current,
        lastStateChangedAt: occurredAt,
        searchState: searchingState
      }));

      recordAbandonmentEvent({
        occurredAt,
        reason,
        relatedOpponentRequestId: opponentRequest.requestId,
        request
      });
      recordAbandonmentEvent({
        occurredAt,
        reason,
        relatedOpponentRequestId: request.requestId,
        request: opponentRequest
      });
    }
  };
}
