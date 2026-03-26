/* Purpose: Represent authoritative UC-42 per-match turn and timer state with monotonic version validation. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }
}

function normalizeNumber(value, fieldName) {
  if (!Number.isInteger(value)) {
    throw new Error(`${fieldName} must be an integer.`);
  }

  return value;
}

/**
 * Create one authoritative match synchronization state snapshot.
 * @param {{
 *   currentTurnOwnerId: string,
 *   matchId: string,
 *   stateVersion?: number,
 *   timerRemainingMs: number,
 *   turnIndex?: number,
 *   updatedAt?: string
 * }} input
 */
export function createMatchSynchronizationState({
  currentTurnOwnerId,
  matchId,
  stateVersion = 0,
  timerRemainingMs,
  turnIndex = 0,
  updatedAt = new Date().toISOString()
}) {
  assertNonEmptyString(matchId, 'matchId');
  assertNonEmptyString(currentTurnOwnerId, 'currentTurnOwnerId');

  const normalizedTimerRemainingMs = normalizeNumber(timerRemainingMs, 'timerRemainingMs');
  if (normalizedTimerRemainingMs < 0) {
    throw new Error('timerRemainingMs cannot be negative.');
  }

  const normalizedTurnIndex = normalizeNumber(turnIndex, 'turnIndex');
  const normalizedStateVersion = normalizeNumber(stateVersion, 'stateVersion');

  return {
    currentTurnOwnerId,
    matchId,
    stateVersion: normalizedStateVersion,
    timerRemainingMs: normalizedTimerRemainingMs,
    turnIndex: normalizedTurnIndex,
    updatedAt,
    applyAuthoritativeUpdate({
      nextTurnOwnerId = currentTurnOwnerId,
      timerRemainingMs: nextTimerRemainingMs = normalizedTimerRemainingMs,
      updatedAt: nextUpdatedAt = new Date().toISOString()
    }) {
      return createMatchSynchronizationState({
        currentTurnOwnerId: nextTurnOwnerId,
        matchId,
        stateVersion: normalizedStateVersion + 1,
        timerRemainingMs: nextTimerRemainingMs,
        turnIndex: normalizedTurnIndex + (nextTurnOwnerId !== currentTurnOwnerId ? 1 : 0),
        updatedAt: nextUpdatedAt
      });
    }
  };
}
