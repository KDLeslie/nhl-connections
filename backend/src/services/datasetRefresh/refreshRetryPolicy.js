/* Purpose: Retry UC-38 source fetch work before the refresh run is marked as a failed fetch. */

/**
 * Create the refresh retry policy.
 * @param {{
 *   maxFetchRetries: number
 * }} options
 */
export function createRefreshRetryPolicy({ maxFetchRetries }) {
  return {
    async run(operation) {
      let lastError;

      for (let attempt = 1; attempt <= maxFetchRetries; attempt += 1) {
        try {
          return await operation(attempt);
        } catch (error) {
          lastError = error;
        }
      }

      if (lastError instanceof Error) {
        lastError.retryAttempts = maxFetchRetries;
      }

      throw lastError;
    }
  };
}

