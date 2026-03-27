/* Purpose: Provide the deterministic UC-43 server ordering rule for concurrent submissions. */

/**
 * Create the concurrent ordering policy helper.
 */
export function createConcurrentOrderingPolicy() {
  return {
    compare(left, right) {
      const leftAt = Date.parse(left.serverReceivedAt);
      const rightAt = Date.parse(right.serverReceivedAt);
      if (leftAt !== rightAt) {
        return leftAt - rightAt;
      }

      return left.ingressSequence - right.ingressSequence;
    }
  };
}

