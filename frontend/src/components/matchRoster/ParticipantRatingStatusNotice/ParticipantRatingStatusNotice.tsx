/* Purpose: Render roster-level restricted, loading, temporary-unavailable, retry, and access-denied participant-rating notices for UC-027. */
import React from 'react';
import type { MatchParticipantRatingsPanelState } from '../../../state/matchParticipantRatings/matchParticipantRatingsState';
import type { MatchParticipantRatingsVisibilityPolicy } from '../../../services/matchParticipantRatings/matchParticipantRatingsApiClient';

export interface ParticipantRatingStatusNoticeProps {
  manualRetryAvailable?: boolean;
  message?: string | null;
  nextAutoRetrySeconds?: number | null;
  onManualRetry?: () => void;
  panelState: MatchParticipantRatingsPanelState;
  visibilityPolicy?: MatchParticipantRatingsVisibilityPolicy | null;
}

/**
 * Render canonical participant-rating notices without duplicating policy or retry wording across surfaces.
 */
export function ParticipantRatingStatusNotice({
  manualRetryAvailable = false,
  message = null,
  nextAutoRetrySeconds = null,
  onManualRetry,
  panelState,
  visibilityPolicy = null
}: ParticipantRatingStatusNoticeProps) {
  const showRestrictedNotice =
    visibilityPolicy === 'restricted_rating_hidden' &&
    (panelState === 'loaded' || panelState === 'partial_success');
  const showTemporaryNotice =
    panelState === 'partial_success' || panelState === 'temporary_unavailable';

  if (panelState === 'loading') {
    return (
      <article data-testid="participant-rating-status-loading">
        <p>Loading current participant ratings...</p>
      </article>
    );
  }

  if (panelState === 'access_denied') {
    return (
      <article data-testid="participant-rating-status-access-denied">
        <p>{message ?? 'Participant ratings are unavailable for this match view.'}</p>
      </article>
    );
  }

  if (!showRestrictedNotice && !showTemporaryNotice) {
    return null;
  }

  return (
    <>
      {showRestrictedNotice ? (
        <article data-testid="participant-rating-status-restricted">
          <p>Exact opponent ELO is hidden in this match mode.</p>
          <p>
            Players may still appear as provisional or unrated, rating hidden, or temporarily
            unavailable while refresh completes.
          </p>
        </article>
      ) : null}

      {showTemporaryNotice ? (
        <article data-testid="participant-rating-status-temporary">
          <p>
            {message ??
              (panelState === 'partial_success'
                ? 'Some participant ratings are temporarily unavailable. We will keep retrying.'
                : 'Participant ratings are temporarily unavailable. We will keep retrying.')}
          </p>
          {typeof nextAutoRetrySeconds === 'number' ? (
            <p data-testid="participant-rating-status-auto-retry">
              Auto retry in {nextAutoRetrySeconds}s
            </p>
          ) : null}
          {manualRetryAvailable ? (
            <button
              data-testid="participant-rating-status-manual-retry"
              onClick={() => {
                onManualRetry?.();
              }}
              type="button"
            >
              Retry participant ratings
            </button>
          ) : null}
        </article>
      ) : null}
    </>
  );
}
