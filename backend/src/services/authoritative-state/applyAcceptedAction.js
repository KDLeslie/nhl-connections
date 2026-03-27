/* Purpose: Apply one accepted UC-43 action patch and increment the authoritative version. */

/**
 * Create the accepted-action applier.
 * @param {{
 *   orderingService: ReturnType<import('../realtime/matchStateOrderingService.js').createMatchStateOrderingService>
 * }} options
 */
export function createApplyAcceptedAction({
  orderingService
}) {
  return {
    apply({ action, actionId, currentState }) {
      return orderingService.advance({
        appliedFromActionId: actionId,
        currentState,
        patch: {
          lastActionSummary: action.summary ?? null,
          lastCanonicalPlayerId: action.payload?.toPlayerId ?? currentState.lastCanonicalPlayerId ?? null,
          phase: action.nextPhase ?? currentState.phase,
          scores: action.scores ?? currentState.scores,
          timerRemainingMs: action.timerRemainingMs ?? currentState.timerRemainingMs,
          turnOwnerParticipantId:
            action.nextTurnOwnerParticipantId ?? currentState.turnOwnerParticipantId
        }
      });
    }
  };
}

