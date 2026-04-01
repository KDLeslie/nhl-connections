/* Purpose: Define provisional UC-26 rating policy multipliers for new participants. */

const DEFAULT_PROVISIONAL_K_FACTOR = 48;

/**
 * Create the provisional rating policy service.
 * @param {{ kFactor?: number }} options
 */
export function createProvisionalRatingPolicyService({ kFactor = DEFAULT_PROVISIONAL_K_FACTOR } = {}) {
  const resolvedKFactor = Number.isFinite(kFactor) ? kFactor : DEFAULT_PROVISIONAL_K_FACTOR;

  return {
    getKFactor() {
      return resolvedKFactor;
    }
  };
}
