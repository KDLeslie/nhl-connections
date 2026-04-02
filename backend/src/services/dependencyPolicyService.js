/* Purpose: Evaluate UC-45 dependency availability and fail-closed fallback decisions. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the dependency policy evaluator.
 * @param {{
 *   clock: { now: () => Date },
 *   canonicalPlayerResolver: { isAvailable: () => boolean },
 *   usedPlayerReservationStore: { isAvailable: () => boolean }
 * }} options
 */
export function createDependencyPolicyService({
  clock,
  canonicalPlayerResolver,
  usedPlayerReservationStore
}) {
  const evaluations = new Map();

  function evaluate({ submissionId }) {
    const canonicalIdentityDependencyStatus = canonicalPlayerResolver.isAvailable()
      ? 'available'
      : 'unavailable';
    const usedPlayerRecordDependencyStatus = usedPlayerReservationStore.isAvailable()
      ? 'available'
      : 'unavailable';
    const fallbackApplied =
      canonicalIdentityDependencyStatus === 'unavailable' ||
      usedPlayerRecordDependencyStatus === 'unavailable';

    if (canonicalIdentityDependencyStatus === 'unavailable') {
      canonicalPlayerResolver.consumeUnavailability?.();
    }
    if (usedPlayerRecordDependencyStatus === 'unavailable') {
      usedPlayerReservationStore.consumeUnavailability?.();
    }

    const record = {
      canonicalIdentityDependencyStatus,
      fallbackApplied,
      fallbackPolicy: 'fail_closed_reject_submission',
      fallbackTriggerCondition: 'any_required_dependency_unavailable',
      recordedAt: clock.now().toISOString(),
      submissionId,
      usedPlayerRecordDependencyStatus
    };
    evaluations.set(submissionId, record);
    return cloneValue(record);
  }

  return {
    evaluate,
    getEvaluation({ submissionId }) {
      return cloneValue(evaluations.get(submissionId) ?? null);
    }
  };
}
