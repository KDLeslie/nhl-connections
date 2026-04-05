/* Purpose: Define UC-46 connection lifecycle states and safe transition helpers. */

export const CONNECTION_STATE = Object.freeze({
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  UNRESPONSIVE: 'unresponsive',
  REJOINING: 'rejoining'
});

export const ACTION_ELIGIBILITY = Object.freeze({
  ELIGIBLE: 'eligible',
  BLOCKED_UNTIL_RESYNC: 'blocked_until_resync',
  TIMEOUT_LOST: 'timeout_lost'
});

function cloneValue(value) {
  return structuredClone(value);
}

function createStateRecord({ matchId, participantId, now }) {
  return {
    actionEligibility: ACTION_ELIGIBILITY.ELIGIBLE,
    connectionState: CONNECTION_STATE.CONNECTED,
    disconnectReason: null,
    lastStateChangeAt: now,
    matchId,
    participantId
  };
}

/**
 * Create shared lifecycle helpers for UC-46 connection state.
 * @param {{ clock?: { now: () => Date } }} options
 */
export function createConnectionStatePolicy({
  clock = {
    now: () => new Date()
  }
} = {}) {
  const stateByMatchId = new Map();

  function getMatchMap(matchId) {
    if (!stateByMatchId.has(matchId)) {
      stateByMatchId.set(matchId, new Map());
    }
    return stateByMatchId.get(matchId);
  }

  function ensureState({ matchId, participantId }) {
    const matchMap = getMatchMap(matchId);
    if (!matchMap.has(participantId)) {
      matchMap.set(
        participantId,
        createStateRecord({
          matchId,
          participantId,
          now: clock.now().toISOString()
        })
      );
    }
    return cloneValue(matchMap.get(participantId));
  }

  function setState({ matchId, participantId, nextState }) {
    const matchMap = getMatchMap(matchId);
    matchMap.set(participantId, cloneValue(nextState));
    return cloneValue(nextState);
  }

  function transition({ matchId, participantId, nextState }) {
    return setState({
      matchId,
      participantId,
      nextState: {
        ...ensureState({ matchId, participantId }),
        ...nextState,
        lastStateChangeAt: clock.now().toISOString()
      }
    });
  }

  function markDisconnected({ matchId, participantId, reason = 'explicit_disconnect' }) {
    const current = ensureState({ matchId, participantId });
    return transition({
      matchId,
      participantId,
      nextState: {
        actionEligibility:
          current.actionEligibility === ACTION_ELIGIBILITY.TIMEOUT_LOST
            ? ACTION_ELIGIBILITY.TIMEOUT_LOST
            : ACTION_ELIGIBILITY.BLOCKED_UNTIL_RESYNC,
        connectionState: CONNECTION_STATE.DISCONNECTED,
        disconnectReason: reason
      }
    });
  }

  function markUnresponsive({ matchId, participantId, reason = 'unresponsive_timeout' }) {
    const current = ensureState({ matchId, participantId });
    return transition({
      matchId,
      participantId,
      nextState: {
        actionEligibility:
          current.actionEligibility === ACTION_ELIGIBILITY.TIMEOUT_LOST
            ? ACTION_ELIGIBILITY.TIMEOUT_LOST
            : ACTION_ELIGIBILITY.BLOCKED_UNTIL_RESYNC,
        connectionState: CONNECTION_STATE.UNRESPONSIVE,
        disconnectReason: reason
      }
    });
  }

  function markRejoining({ matchId, participantId }) {
    return transition({
      matchId,
      participantId,
      nextState: {
        actionEligibility: ACTION_ELIGIBILITY.BLOCKED_UNTIL_RESYNC,
        connectionState: CONNECTION_STATE.REJOINING,
        disconnectReason: null
      }
    });
  }

  function markConnected({ matchId, participantId }) {
    const current = ensureState({ matchId, participantId });
    return transition({
      matchId,
      participantId,
      nextState: {
        actionEligibility:
          current.actionEligibility === ACTION_ELIGIBILITY.TIMEOUT_LOST
            ? ACTION_ELIGIBILITY.TIMEOUT_LOST
            : ACTION_ELIGIBILITY.ELIGIBLE,
        connectionState: CONNECTION_STATE.CONNECTED,
        disconnectReason: null
      }
    });
  }

  function markTimeoutLoss({ matchId, participantId }) {
    const current = ensureState({ matchId, participantId });
    return transition({
      matchId,
      participantId,
      nextState: {
        actionEligibility: ACTION_ELIGIBILITY.TIMEOUT_LOST,
        connectionState: current.connectionState,
        disconnectReason: current.disconnectReason
      }
    });
  }

  return {
    ensureState,
    markConnected,
    markDisconnected,
    markRejoining,
    markTimeoutLoss,
    markUnresponsive,
    setState,
    transition
  };
}
