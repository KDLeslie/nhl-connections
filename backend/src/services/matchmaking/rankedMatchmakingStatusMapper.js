/* Purpose: Map ranked queue runtime state into canonical UC-28 status payloads and message codes. */
import {
  MATCHMAKING_MESSAGE_CODE,
  MATCHMAKING_NOTIFICATION_TYPE
} from '../../models/matchmaking/matchmakingNotificationModel.js';
import {
  MATCHMAKING_SELECTION_REASON
} from '../../models/matchmaking/matchmakingCandidateSetModel.js';
import {
  MATCHMAKING_ACTIVE_BAND_STATE
} from '../../models/matchmaking/matchmakingSearchPolicyModel.js';
import {
  RANKED_MATCHMAKING_REQUEST_STATUS
} from '../../models/matchmaking/rankedMatchmakingRequestModel.js';

function mapMessageCode({ request, latestNotification }) {
  if (latestNotification?.messageCode) {
    return latestNotification.messageCode;
  }

  if (request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED) {
    return MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_MATCHED;
  }

  if (request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.TIMED_OUT) {
    return MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_NO_MATCH_FOUND;
  }

  if (request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND) {
    return MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_EXPANDED;
  }

  if (request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE) {
    return MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_REQUEUED;
  }

  return MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_SEARCHING;
}

function mapPreferredOpponentClass({ latestCandidateSet, searchPolicy }) {
  if (
    latestCandidateSet?.selectionReason ===
    MATCHMAKING_SELECTION_REASON.PREFERRED_PROVISIONAL_OPPONENT
  ) {
    return 'provisional_preferred';
  }

  if (
    latestCandidateSet?.selectionReason ===
    MATCHMAKING_SELECTION_REASON.BEST_CONNECTION_WITHIN_BAND
  ) {
    return 'connection_priority_within_band';
  }

  if (searchPolicy?.preferProvisionalOpponents) {
    return 'provisional_preferred';
  }

  return 'none';
}

function mapActiveBandState(searchPolicy) {
  if (!searchPolicy) {
    return MATCHMAKING_ACTIVE_BAND_STATE.INITIAL;
  }

  return searchPolicy.activeBandLevel > 0
    ? MATCHMAKING_ACTIVE_BAND_STATE.EXPANDED
    : MATCHMAKING_ACTIVE_BAND_STATE.INITIAL;
}

/**
 * Create ranked queue status-response mappers.
 */
export function createRankedMatchmakingStatusMapper() {
  return {
    toQueueEntryAccepted({ request, searchPolicy }) {
      return {
        activeBandState: mapActiveBandState(searchPolicy),
        messageCode: mapMessageCode({
          latestNotification: null,
          request
        }),
        participantId: request.participantId ?? null,
        ratingStatus: request.ratingStatus,
        requestId: request.requestId,
        status: request.searchState,
        timeoutAt: request.timeoutAt,
        waitProgressSeconds: request.waitProgressSeconds
      };
    },
    toStatusPayload({ latestCandidateSet, latestNotification, request, searchPolicy }) {
      const messageCode = mapMessageCode({
        latestNotification,
        request
      });
      const preferredOpponentClass = mapPreferredOpponentClass({
        latestCandidateSet,
        searchPolicy
      });

      const payload = {
        activeBandState: mapActiveBandState(searchPolicy),
        matchId: request.matchId ?? null,
        messageCode,
        participantId: request.participantId ?? null,
        preferredOpponentClass,
        ratingStatus: request.ratingStatus,
        requestId: request.requestId,
        status: request.searchState,
        timeoutAt: request.timeoutAt,
        waitProgressSeconds: request.waitProgressSeconds
      };

      if (
        request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE &&
        latestNotification?.notificationType === MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY
      ) {
        return {
          ...payload,
          messageCode: MATCHMAKING_MESSAGE_CODE.RANKED_QUEUE_CREATION_DELAY
        };
      }

      return payload;
    }
  };
}
