/* Purpose: Resolve UC-46 timeout outcomes for disconnected or unresponsive participants. */
import { CONNECTION_STATE } from '../connection/connectionStatePolicy.js';

function getTurnId(match) {
  return match.state?.currentTurnId ?? match.state?.turnId ?? 'turn-unknown';
}

/**
 * Create the timeout outcome resolver.
 * @param {{
 *   clock?: { now: () => Date },
 *   connectionStatePolicy: ReturnType<import('../connection/connectionStatePolicy.js').createConnectionStatePolicy>
 * }} options
 */
export function createTimeoutOutcomeResolver({
  clock = {
    now: () => new Date()
  },
  connectionStatePolicy
}) {
  return {
    resolve({ match, triggeredAt = clock.now() }) {
      const participants = match.participants ?? [];
      const states = participants.map((participant) =>
        connectionStatePolicy.ensureState({
          matchId: match.matchId,
          participantId: participant.participantId
        })
      );

      const disconnectedParticipants = states.filter((state) =>
        [CONNECTION_STATE.DISCONNECTED, CONNECTION_STATE.UNRESPONSIVE].includes(
          state.connectionState
        )
      );

      let losingParticipantId = participants[0]?.participantId ?? null;
      let outcomeReason = 'disconnect_timeout';

      if (disconnectedParticipants.length === 0) {
        losingParticipantId = match.state?.turnOwnerParticipantId ?? losingParticipantId;
        outcomeReason = 'unresponsive_timeout';
      } else if (disconnectedParticipants.length === participants.length) {
        losingParticipantId = match.state?.turnOwnerParticipantId ?? losingParticipantId;
        outcomeReason = 'both_disconnected_first_timer_expired';
      } else {
        const disconnectedState = disconnectedParticipants[0];
        losingParticipantId = disconnectedState.participantId;
        outcomeReason =
          disconnectedState.connectionState === CONNECTION_STATE.UNRESPONSIVE
            ? 'unresponsive_timeout'
            : 'disconnect_timeout';
      }

      if (losingParticipantId) {
        connectionStatePolicy.markTimeoutLoss({
          matchId: match.matchId,
          participantId: losingParticipantId
        });
      }

      if (!match.state) {
        match.state = {};
      }
      match.state.phase = 'completed';
      match.status = 'completed';

      const finalizedAt = clock.now().toISOString();
      return {
        losingParticipantId,
        matchId: match.matchId,
        outcomeReason,
        resolutionFinalizedAt: finalizedAt,
        triggerTurnId: getTurnId(match),
        triggeredAt:
          triggeredAt instanceof Date ? triggeredAt.toISOString() : String(triggeredAt),
        winningParticipantId: participants.find(
          (participant) => participant.participantId !== losingParticipantId
        )?.participantId
      };
    }
  };
}
