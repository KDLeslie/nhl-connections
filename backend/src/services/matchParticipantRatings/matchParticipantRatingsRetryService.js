/* Purpose: Track UC-027 retry cadence so the first auto retry happens quickly and later retries stay bounded. */

/**
 * Create one retry-cadence helper for participant-rating requests.
 * @param {{
 *   repository: ReturnType<import('../../repositories/matchParticipantRatings/matchParticipantRatingsRepository.js').createMatchParticipantRatingsRepository>
 * }} options
 */
export function createMatchParticipantRatingsRetryService({ repository }) {
  return {
    clearFailureSequence(viewerKey) {
      repository.resetRetrySequence(viewerKey);
    },
    scheduleNextRetry(viewerKey) {
      const nextSequence = repository.setRetrySequence(
        viewerKey,
        repository.getRetrySequence(viewerKey) + 1
      );

      return {
        nextAutoRetrySeconds: nextSequence === 1 ? 5 : 15,
        retrySequence: nextSequence
      };
    }
  };
}
