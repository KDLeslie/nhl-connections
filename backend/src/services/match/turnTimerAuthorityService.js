/* Purpose: Enforce UC-46 server-authoritative turn timer progression during disconnects. */

function nextTurnOwner(participants, currentOwner) {
  if (!Array.isArray(participants) || participants.length === 0) {
    return currentOwner ?? null;
  }

  const index = participants.findIndex((participant) => participant.participantId === currentOwner);
  if (index === -1) {
    return participants[0].participantId ?? null;
  }

  const nextIndex = (index + 1) % participants.length;
  return participants[nextIndex]?.participantId ?? currentOwner ?? null;
}

/**
 * Create authoritative turn-timer helpers.
 */
export function createTurnTimerAuthorityService() {
  return {
    applyTimerTick({ match, elapsedMs }) {
      const previousRemaining = Number.isFinite(match.state?.timerRemainingMs)
        ? match.state.timerRemainingMs
        : 0;
      const nextRemaining = Math.max(0, previousRemaining - elapsedMs);
      if (!match.state) {
        match.state = {};
      }
      match.state.timerRemainingMs = nextRemaining;

      const turnExpired = previousRemaining > 0 && nextRemaining === 0;
      const turnOwnerParticipantId = match.state.turnOwnerParticipantId ?? null;
      let turnLostParticipantId = null;

      if (turnExpired) {
        turnLostParticipantId = turnOwnerParticipantId;
        match.state.turnOwnerParticipantId = nextTurnOwner(
          match.participants,
          turnOwnerParticipantId
        );
      }

      return {
        timerRemainingMs: nextRemaining,
        turnExpired,
        turnLostParticipantId,
        turnOwnerParticipantId: match.state.turnOwnerParticipantId ?? null
      };
    }
  };
}
