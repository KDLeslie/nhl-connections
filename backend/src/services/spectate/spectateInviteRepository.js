/* Purpose: Persist UC-20 invite and spectator-session runtime state in a deterministic in-memory store. */
import { isActiveSpectatorSession } from '../../models/SpectatorSession.js';

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the spectate invite repository.
 */
export function createSpectateInviteRepository() {
  const invitesById = new Map();
  const inviteIdsByMatchId = new Map();
  const spectatorSessionsById = new Map();
  const spectatorSessionIdsByMatchId = new Map();

  function indexInvite(invite) {
    const inviteIds = inviteIdsByMatchId.get(invite.matchId) ?? new Set();
    inviteIds.add(invite.inviteId);
    inviteIdsByMatchId.set(invite.matchId, inviteIds);
    invitesById.set(invite.inviteId, cloneValue(invite));
  }

  function indexSpectatorSession(spectatorSession) {
    const sessionIds = spectatorSessionIdsByMatchId.get(spectatorSession.matchId) ?? new Set();
    sessionIds.add(spectatorSession.sessionId);
    spectatorSessionIdsByMatchId.set(spectatorSession.matchId, sessionIds);
    spectatorSessionsById.set(spectatorSession.sessionId, cloneValue(spectatorSession));
  }

  function listInvitesForMatch(matchId) {
    return [...(inviteIdsByMatchId.get(matchId) ?? new Set())]
      .map((inviteId) => invitesById.get(inviteId))
      .filter(Boolean);
  }

  function listSessionsForMatch(matchId) {
    return [...(spectatorSessionIdsByMatchId.get(matchId) ?? new Set())]
      .map((sessionId) => spectatorSessionsById.get(sessionId))
      .filter(Boolean);
  }

  return {
    clear() {
      invitesById.clear();
      inviteIdsByMatchId.clear();
      spectatorSessionsById.clear();
      spectatorSessionIdsByMatchId.clear();
    },
    createInvite(invite) {
      if (invitesById.has(invite.inviteId)) {
        throw new Error(`Spectate invite ${invite.inviteId} already exists.`);
      }

      indexInvite(invite);
      return this.getInvite(invite.inviteId);
    },
    createSpectatorSession(spectatorSession) {
      if (spectatorSessionsById.has(spectatorSession.sessionId)) {
        throw new Error(`Spectator session ${spectatorSession.sessionId} already exists.`);
      }

      indexSpectatorSession(spectatorSession);
      return this.getSpectatorSession(spectatorSession.sessionId);
    },
    findActiveSpectatorSession({ matchId, spectatorUserId }) {
      const activeSession =
        listSessionsForMatch(matchId)
          .find(
            (spectatorSession) =>
              spectatorSession.spectatorUserId === spectatorUserId &&
              isActiveSpectatorSession(spectatorSession)
          ) ?? null;

      return activeSession ? cloneValue(activeSession) : null;
    },
    findLatestInvite({ friendUserId, matchId }) {
      const invites = listInvitesForMatch(matchId)
        .filter((invite) => invite.friendUserId === friendUserId)
        .sort((left, right) => {
          const leftTimestamp = Date.parse(left.updatedAt ?? left.createdAt);
          const rightTimestamp = Date.parse(right.updatedAt ?? right.createdAt);
          return rightTimestamp - leftTimestamp;
        });

      return invites[0] ? cloneValue(invites[0]) : null;
    },
    getInvite(inviteId) {
      const invite = invitesById.get(inviteId);
      return invite ? cloneValue(invite) : null;
    },
    getSpectatorSession(sessionId) {
      const spectatorSession = spectatorSessionsById.get(sessionId);
      return spectatorSession ? cloneValue(spectatorSession) : null;
    },
    listActiveSpectatorSessions(matchId) {
      return listSessionsForMatch(matchId)
        .filter(isActiveSpectatorSession)
        .map(cloneValue);
    },
    listInvitesForFriend(friendUserId) {
      return [...invitesById.values()]
        .filter((invite) => invite.friendUserId === friendUserId)
        .map(cloneValue);
    },
    listMatchInvites(matchId) {
      return listInvitesForMatch(matchId).map(cloneValue);
    },
    listSpectatorSessions(matchId) {
      return listSessionsForMatch(matchId).map(cloneValue);
    },
    updateInvite(inviteId, updater) {
      const currentInvite = invitesById.get(inviteId);
      if (!currentInvite) {
        return null;
      }

      const nextInvite = updater(cloneValue(currentInvite));
      if (!nextInvite) {
        return null;
      }

      invitesById.set(inviteId, cloneValue(nextInvite));
      return this.getInvite(inviteId);
    },
    updateSpectatorSession(sessionId, updater) {
      const currentSession = spectatorSessionsById.get(sessionId);
      if (!currentSession) {
        return null;
      }

      const nextSession = updater(cloneValue(currentSession));
      if (!nextSession) {
        return null;
      }

      spectatorSessionsById.set(sessionId, cloneValue(nextSession));
      return this.getSpectatorSession(sessionId);
    }
  };
}
