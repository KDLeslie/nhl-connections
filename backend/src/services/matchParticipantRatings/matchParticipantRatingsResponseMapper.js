/* Purpose: Map UC-027 repository and policy results into stable participant items and HTTP payload shapes. */
import {
  createMatchParticipantRatingPanelState
} from '../../models/matchParticipantRatings/matchParticipantRatingPanelStateModel.js';
import {
  createMatchParticipantRatingView
} from '../../models/matchParticipantRatings/matchParticipantRatingViewModel.js';

function toVisibilityPolicyLabel(policyEvaluation) {
  if (policyEvaluation.allowedDisplay === 'rating_hidden') {
    return policyEvaluation.privacyRestricted
      ? 'privacy_restricted_rating_hidden'
      : 'non_ranked_rating_hidden';
  }

  return 'exact_rating_display';
}

/**
 * Create one mapper for participant-rating service outputs.
 */
export function createMatchParticipantRatingsResponseMapper() {
  return {
    createLoadedPanelState({ participantIds, requestId, updatedAt }) {
      return createMatchParticipantRatingPanelState({
        lastUpdatedAt: updatedAt,
        panelAvailability: 'loaded',
        participantIds,
        requestId
      });
    },
    createPartialSuccessPanelState({ participantIds, requestId, updatedAt }) {
      return createMatchParticipantRatingPanelState({
        autoRetryScheduled: true,
        lastUpdatedAt: updatedAt,
        manualRetryAvailable: true,
        noticeTextKey: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE',
        panelAvailability: 'partial_success',
        participantIds,
        requestId,
        retryControlsOperable: true,
        temporaryNoticeVisible: true
      });
    },
    createTemporarilyUnavailablePanelState({ requestId, updatedAt }) {
      return createMatchParticipantRatingPanelState({
        autoRetryScheduled: true,
        lastUpdatedAt: updatedAt,
        manualRetryAvailable: true,
        noticeTextKey: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE',
        panelAvailability: 'temporarily_unavailable',
        requestId,
        retryControlsOperable: true,
        temporaryNoticeVisible: true
      });
    },
    mapParticipantView({
      generatedAt,
      participant,
      policyEvaluation,
      ratingRecord,
      requestId,
      unavailableAt
    }) {
      if (unavailableAt) {
        return createMatchParticipantRatingView({
          displayName: participant.displayName,
          generatedAt: unavailableAt,
          participantId: participant.participantId,
          policyReason: 'retrieval_temporarily_unavailable',
          ratingState: 'temporarily_unavailable',
          requestId
        });
      }

      if (!ratingRecord) {
        return createMatchParticipantRatingView({
          displayName: participant.displayName,
          generatedAt,
          participantId: participant.participantId,
          policyReason: 'no_established_rating',
          ratingState: 'provisional_unrated',
          requestId
        });
      }

      if (policyEvaluation.allowedDisplay === 'rating_hidden') {
        return createMatchParticipantRatingView({
          displayName: participant.displayName,
          generatedAt,
          participantId: participant.participantId,
          policyReason: policyEvaluation.privacyRestricted
            ? 'privacy_restriction'
            : 'non_ranked_restriction',
          ratingState: 'rating_hidden',
          requestId
        });
      }

      return createMatchParticipantRatingView({
        displayName: participant.displayName,
        exactEloRating: ratingRecord.eloRating,
        generatedAt,
        participantId: participant.participantId,
        policyReason: 'exact_rating_display',
        ratingState: 'exact_rating',
        requestId
      });
    },
    toLoadedPayload({ generatedAt, matchId, participants, phase, policyEvaluation }) {
      return {
        autoRetryScheduled: false,
        generatedAt,
        manualRetryAvailable: false,
        matchId,
        panelState: 'loaded',
        participants,
        phase,
        temporaryNoticeVisible: false,
        visibilityPolicy: toVisibilityPolicyLabel(policyEvaluation)
      };
    },
    toPartialSuccessPayload({
      generatedAt,
      matchId,
      nextAutoRetrySeconds,
      participants,
      phase,
      policyEvaluation
    }) {
      return {
        autoRetryScheduled: true,
        generatedAt,
        manualRetryAvailable: true,
        matchId,
        nextAutoRetrySeconds,
        panelState: 'partial_success',
        participants,
        phase,
        temporaryNoticeVisible: true,
        visibilityPolicy: toVisibilityPolicyLabel(policyEvaluation)
      };
    },
    toTemporaryUnavailablePayload({ matchId, nextAutoRetrySeconds, phase }) {
      return {
        autoRetryScheduled: true,
        manualRetryAvailable: true,
        matchId,
        message: 'Participant ratings are temporarily unavailable. We will retry automatically.',
        messageCode: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE',
        nextAutoRetrySeconds,
        panelState: 'temporarily_unavailable',
        phase,
        retryable: true,
        status: 'temporary_unavailable'
      };
    }
  };
}
