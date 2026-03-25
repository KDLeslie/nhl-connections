/* Purpose: Normalize authoritative realtime match-state versions and snapshots for UC-40. */

function assertInteger(value, fieldName) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${fieldName} must be a non-negative integer.`);
  }
}

/**
 * Create one authoritative realtime state version record.
 * @param {{
 *   matchId: string,
 *   stateVersion: number,
 *   state: Record<string, unknown>,
 *   appliedFromActionId?: string | null,
 *   publishedAt: string
 * }} input
 */
export function createMatchStateVersion(input) {
  if (typeof input.matchId !== 'string' || input.matchId.trim().length === 0) {
    throw new TypeError('matchId must be a non-empty string.');
  }

  assertInteger(input.stateVersion, 'stateVersion');

  return {
    appliedFromActionId: input.appliedFromActionId ?? null,
    matchId: input.matchId,
    publishedAt: input.publishedAt,
    state: structuredClone(input.state ?? {}),
    stateVersion: input.stateVersion
  };
}
