/* Purpose: Return UC-45 dependency evaluation results for a submission. */
import { ApiError } from '../error-handler.js';
import { validateSubmissionParams } from './schema.js';

/**
 * Create the dependency-evaluation handler.
 * @param {{
 *   dependencyPolicyService: ReturnType<import('../../services/dependencyPolicyService.js').createDependencyPolicyService>
 * }} options
 */
export function createGetDependencyEvaluation({ dependencyPolicyService }) {
  return {
    get(request, response, next) {
      const validation = validateSubmissionParams(request.params);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_dependency_evaluation_request',
            fieldErrors: validation.fieldErrors,
            message: 'The dependency evaluation request is invalid.',
            status: 400
          });
        }

        const evaluation = dependencyPolicyService.getEvaluation({
          submissionId: validation.input.submissionId
        });
        if (!evaluation) {
          throw new ApiError({
            errorCode: 'submission_not_found',
            message: `No submission exists for ${validation.input.submissionId}.`,
            status: 404
          });
        }

        response.status(200).json({
          canonicalIdentityDependencyStatus: evaluation.canonicalIdentityDependencyStatus,
          fallbackApplied: evaluation.fallbackApplied,
          fallbackPolicy: evaluation.fallbackPolicy,
          fallbackTriggerCondition: evaluation.fallbackTriggerCondition,
          submissionId: evaluation.submissionId,
          usedPlayerRecordDependencyStatus: evaluation.usedPlayerRecordDependencyStatus
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
