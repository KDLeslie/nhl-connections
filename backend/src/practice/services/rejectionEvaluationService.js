/* Purpose: Evaluate single-player practice submissions into accepted or structured rejection outcomes. */
import { PRACTICE_REASON_CATEGORY } from '../types.js';

/**
 * Create the UC-30 rejection-evaluation service.
 * @param {{
 *   rejectionPayloadBuilder: ReturnType<import('./rejectionPayloadBuilder.js').createRejectionPayloadBuilder>
 * }} options
 */
export function createRejectionEvaluationService({
  rejectionPayloadBuilder
}) {
  return {
    /**
     * Evaluate the non-success paths for one submission attempt.
     * @param {{
     *   attempt: { chainPlayerIds: string[] },
     *   dependencyUnavailable?: boolean,
     *   identityResolution: {
     *     canonicalPlayerId?: string,
     *     resolutionStatus: string
     *   },
     *   teammateEvidence?: { qualifyingCandidates?: Array<Record<string, unknown>> }
     * }} options
     */
    evaluate({
      attempt,
      dependencyUnavailable = false,
      identityResolution,
      teammateEvidence = {
        qualifyingCandidates: []
      }
    }) {
      if (dependencyUnavailable) {
        return {
          kind: 'rejected',
          rejection: rejectionPayloadBuilder.build({
            reasonCategory: PRACTICE_REASON_CATEGORY.DEPENDENCY_UNAVAILABLE
          })
        };
      }

      if (identityResolution.resolutionStatus !== 'resolved') {
        return {
          kind: 'rejected',
          rejection: rejectionPayloadBuilder.build({
            reasonCategory: PRACTICE_REASON_CATEGORY.INVALID_PLAYER
          })
        };
      }

      if (attempt.chainPlayerIds.includes(identityResolution.canonicalPlayerId)) {
        return {
          kind: 'rejected',
          rejection: rejectionPayloadBuilder.build({
            reasonCategory: PRACTICE_REASON_CATEGORY.REPEATED_PLAYER
          })
        };
      }

      if ((teammateEvidence.qualifyingCandidates ?? []).length === 0) {
        return {
          kind: 'rejected',
          rejection: rejectionPayloadBuilder.build({
            reasonCategory: PRACTICE_REASON_CATEGORY.NOT_TEAMMATE
          })
        };
      }

      return {
        canonicalPlayerId: identityResolution.canonicalPlayerId,
        kind: 'accepted'
      };
    }
  };
}
