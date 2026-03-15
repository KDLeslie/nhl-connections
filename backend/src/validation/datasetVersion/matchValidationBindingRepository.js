/* Purpose: Persist UC-38 active-match dataset bindings so overlap windows never mix versions. */

import { ApiError } from '../../api/error-handler.js';
import {
  createMatchValidationBinding,
  MATCH_VALIDATION_BINDING_STATUSES
} from '../../models/datasetRefresh/index.js';

function cloneRecord(record) {
  return structuredClone(record);
}

/**
 * Create the match-validation binding repository abstraction.
 */
export function createMatchValidationBindingRepository() {
  const bindings = new Map();

  function getBindingOrThrow(matchId) {
    const binding = bindings.get(matchId);
    if (!binding) {
      throw new ApiError({
        errorCode: 'match_validation_binding_not_found',
        message: `No match-validation binding exists for ${matchId}.`,
        status: 404
      });
    }

    return binding;
  }

  return {
    createBinding(input) {
      const binding = createMatchValidationBinding(input);
      bindings.set(binding.matchId, binding);
      return cloneRecord(binding);
    },
    findActiveBinding(matchId) {
      const binding = bindings.get(matchId);
      if (!binding || binding.bindingStatus !== MATCH_VALIDATION_BINDING_STATUSES.ACTIVE) {
        return null;
      }
      return cloneRecord(binding);
    },
    getBinding(matchId) {
      return cloneRecord(getBindingOrThrow(matchId));
    },
    listBindings() {
      return Array.from(bindings.values()).map(cloneRecord);
    },
    releaseBinding(matchId, releasedAt) {
      const current = getBindingOrThrow(matchId);
      const next = createMatchValidationBinding({
        ...current,
        bindingStatus: MATCH_VALIDATION_BINDING_STATUSES.RELEASED,
        matchId,
        releasedAt
      });
      bindings.set(matchId, next);
      return cloneRecord(next);
    }
  };
}
