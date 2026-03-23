/* Purpose: Define UC-07 realtime turn-guess event names and payload mappers. */

export const TURN_EVENT_TYPE = Object.freeze({
  GUESS_ACCEPTED: 'match.turn.guess.accepted',
  GUESS_REJECTED: 'match.turn.guess.rejected',
  RATE_LIMITED: 'match.turn.rate_limited',
  TIMER_TICK: 'match.turn.timer.tick',
  VALIDATION_PENDING: 'match.turn.validation.pending'
});

export function createAcceptedTurnEvent({
  attemptId,
  matchId,
  nextPlayerId,
  serverTimestamp,
  turnId
}) {
  return {
    eventType: TURN_EVENT_TYPE.GUESS_ACCEPTED,
    payload: {
      attemptId,
      matchId,
      nextPlayerId,
      serverTimestamp,
      turnId
    }
  };
}

export function createRejectedTurnEvent({
  attemptId,
  displayMode,
  matchId,
  reason,
  serverTimestamp,
  turnId
}) {
  return {
    eventType: TURN_EVENT_TYPE.GUESS_REJECTED,
    payload: {
      attemptId,
      displayMode,
      matchId,
      reason,
      serverTimestamp,
      turnId
    }
  };
}

export function createRateLimitedTurnEvent({
  cooldownUntil,
  matchId,
  message,
  playerId,
  serverTimestamp,
  turnId
}) {
  return {
    eventType: TURN_EVENT_TYPE.RATE_LIMITED,
    payload: {
      cooldownUntil,
      matchId,
      message,
      playerId,
      serverTimestamp,
      turnId
    }
  };
}

export function createTimerTickTurnEvent({
  matchId,
  remainingMs,
  serverTimestamp,
  turnId
}) {
  return {
    eventType: TURN_EVENT_TYPE.TIMER_TICK,
    payload: {
      matchId,
      remainingMs,
      serverTimestamp,
      turnId
    }
  };
}

export function createValidationPendingTurnEvent({
  attemptId,
  matchId,
  serverTimestamp,
  turnId
}) {
  return {
    eventType: TURN_EVENT_TYPE.VALIDATION_PENDING,
    payload: {
      attemptId,
      matchId,
      serverTimestamp,
      turnId
    }
  };
}
