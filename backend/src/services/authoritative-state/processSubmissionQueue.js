/* Purpose: Process UC-43 submissions in deterministic server order before validation is applied. */
import { createConcurrentOrderingPolicy } from './concurrentOrderingPolicy.js';

/**
 * Create the submission queue processor.
 * @param {{
 *   orderingPolicy?: ReturnType<import('./concurrentOrderingPolicy.js').createConcurrentOrderingPolicy>
 * }} options
 */
export function createProcessSubmissionQueue({
  orderingPolicy = createConcurrentOrderingPolicy()
} = {}) {
  return {
    next(submissions) {
      return [...submissions].sort((left, right) => orderingPolicy.compare(left, right));
    }
  };
}

