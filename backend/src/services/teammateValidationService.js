/* Purpose: Wrap teammate evidence lookup for UC-06 submission orchestration. */

/**
 * Create the teammate-validation service wrapper.
 * @param {{
 *   nhlEvidenceLookupService: ReturnType<import('./validation/nhlEvidenceLookupService.js').createNhlEvidenceLookupService>
 * }} options
 */
export function createTeammateValidationService({ nhlEvidenceLookupService }) {
  return {
    findTeammateEvidence({ currentPlayerId, submittedCanonicalPlayerId }) {
      return nhlEvidenceLookupService.lookupEvidence({
        currentPlayerId,
        submittedCanonicalPlayerId
      });
    }
  };
}
