/* Purpose: Store UC-17 lobby runtime state, invite credentials, and idempotent create attempts in memory. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the in-memory private-lobby repository.
 */
export function createLobbyRepository() {
  const lobbiesById = new Map();
  const inviteCredentialsByCode = new Map();
  const creationAttempts = [];

  function indexInviteCredentials(lobby) {
    for (const credential of lobby.inviteCredentials) {
      inviteCredentialsByCode.set(credential.inviteCode, cloneValue(credential));
    }
  }

  function normalizeLobbyRecord(lobby) {
    return cloneValue({
      ...lobby,
      inviteCredentials:
        lobby.inviteCredentials ??
        [
          {
            expiresAt: lobby.inviteExpiresAt,
            inviteCode: lobby.inviteCode,
            inviteLink: lobby.inviteLink,
            lobbyId: lobby.lobbyId,
            regeneratedAt: null,
            regeneratedByParticipantId: null,
            status: 'active'
          }
        ],
      participants: lobby.participants ?? []
    });
  }

  function saveLobby(lobby) {
    const normalized = normalizeLobbyRecord(lobby);
    lobbiesById.set(normalized.lobbyId, normalized);
    indexInviteCredentials(normalized);
    return cloneValue(normalized);
  }

  function findRecentAttempt(predicate) {
    const match = [...creationAttempts].reverse().find(predicate);
    return match ? cloneValue(match) : null;
  }

  return {
    addParticipant({ joinedAt, lobbyId, participantId, playerLabel, role }) {
      const lobby = lobbiesById.get(lobbyId);
      if (!lobby) {
        return null;
      }

      const participant = {
        joinedAt,
        participantId,
        playerLabel,
        removedAt: null,
        role
      };
      const updatedLobby = {
        ...lobby,
        participants: [...lobby.participants, participant]
      };
      saveLobby(updatedLobby);
      return cloneValue(participant);
    },
    countLobbies() {
      return lobbiesById.size;
    },
    createLobby(lobby) {
      if (lobbiesById.has(lobby.lobbyId)) {
        return null;
      }

      return saveLobby(lobby);
    },
    exists(lobbyId) {
      return lobbiesById.has(lobbyId);
    },
    findCreationAttemptByFingerprint({
      currentTime,
      requestFingerprint,
      requesterAccountId,
      windowSeconds
    }) {
      const earliestAllowed = currentTime.getTime() - (windowSeconds * 1000);

      return findRecentAttempt(
        (attempt) =>
          attempt.requestFingerprint === requestFingerprint &&
          attempt.requesterAccountId === requesterAccountId &&
          new Date(attempt.createdAt).getTime() >= earliestAllowed
      );
    },
    findCreationAttemptByIdempotencyKey({
      currentTime,
      idempotencyKey,
      requesterAccountId,
      windowSeconds
    }) {
      if (!idempotencyKey) {
        return null;
      }

      const earliestAllowed = currentTime.getTime() - (windowSeconds * 1000);

      return findRecentAttempt(
        (attempt) =>
          attempt.idempotencyKey === idempotencyKey &&
          attempt.requesterAccountId === requesterAccountId &&
          new Date(attempt.createdAt).getTime() >= earliestAllowed
      );
    },
    findInviteCredential(inviteCode) {
      const credential = inviteCredentialsByCode.get(inviteCode);
      return credential ? cloneValue(credential) : null;
    },
    getLobby(lobbyId) {
      const lobby = lobbiesById.get(lobbyId);
      return lobby ? cloneValue(lobby) : null;
    },
    listPublicLobbies() {
      return [...lobbiesById.values()]
        .filter((lobby) => lobby.visibility === 'public')
        .map(cloneValue);
    },
    replaceLobby(lobby) {
      return saveLobby(lobby);
    },
    seedLobby(lobby) {
      return saveLobby(lobby);
    },
    storeCreationAttempt(attempt) {
      creationAttempts.push(cloneValue(attempt));
      return cloneValue(attempt);
    },
    updateLobby(lobbyId, updater) {
      const currentLobby = lobbiesById.get(lobbyId);
      if (!currentLobby) {
        return null;
      }

      const nextLobby = updater(cloneValue(currentLobby));
      return saveLobby(nextLobby);
    }
  };
}
