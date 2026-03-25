/* Purpose: Enforce UC-40 timer-driven loss and rejoin-eligibility boundaries without disconnect timeouts. */
import {
  createParticipantConnectionState,
  PARTICIPANT_CONNECTION_STATE
} from '../../models/realtime/participantConnectionState.js';

/**
 * Create the timer-loss and rejoin policy helper.
 * @param {{ clock?: { now: () => Date } }} options
 */
export function createDisconnectionTimerPolicyService({
  clock = {
    now: () => new Date()
  }
} = {}) {
  return {
    applyConnectionState(previousState, connectionState) {
      return createParticipantConnectionState({
        ...previousState,
        connectionState,
        lastSeenAt: clock.now().toISOString(),
        unsynchronizedAt:
          connectionState === PARTICIPANT_CONNECTION_STATE.UNSYNCHRONIZED
            ? clock.now().toISOString()
            : null
      });
    },
    applyTimerLoss(previousState) {
      return createParticipantConnectionState({
        ...previousState,
        canRejoin: false,
        connectionState: previousState.connectionState,
        timerLossApplied: true
      });
    },
    canRejoin(connectionState) {
      return connectionState.timerLossApplied !== true && connectionState.canRejoin !== false;
    }
  };
}
