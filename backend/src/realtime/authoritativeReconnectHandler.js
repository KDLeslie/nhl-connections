/* Purpose: Coordinate UC-43 reconnect snapshot delivery and deterministic timeout outcomes. */

/**
 * Create the authoritative reconnect handler.
 * @param {{
 *   buildResyncSnapshot: ReturnType<import('../services/authoritative-state/buildResyncSnapshot.js').createBuildResyncSnapshot>,
 *   disconnectTimeoutPolicy: ReturnType<import('../services/authoritative-state/disconnectTimeoutPolicy.js').createDisconnectTimeoutPolicy>
 * }} options
 */
export function createAuthoritativeReconnectHandler({
  buildResyncSnapshot,
  disconnectTimeoutPolicy
}) {
  return {
    buildResync(match) {
      return buildResyncSnapshot.build(match);
    },
    resolveDisconnectTimeout(options) {
      return disconnectTimeoutPolicy.resolve(options);
    }
  };
}

