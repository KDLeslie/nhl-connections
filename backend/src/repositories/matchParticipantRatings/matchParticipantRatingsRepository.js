/* Purpose: Read current match-roster participant identities and persist UC-027 request, retry, and panel snapshots. */
import { ApiError } from '../../api/error-handler.js';
import { DEFAULT_MATCHMAKING_ELO } from '../../models/profileSummaryModel.js';

function cloneValue(value) {
  return structuredClone(value);
}

function readMatchNotFound(matchId) {
  return new ApiError({
    errorCode: 'MATCH_PARTICIPANT_RATINGS_MATCH_NOT_FOUND',
    message: `No current match roster exists for ${matchId}.`,
    status: 404
  });
}

function toGuestLabel(participant) {
  if (
    typeof participant?.guestSessionId === 'string' &&
    participant.guestSessionId.trim().length > 0
  ) {
    return `Guest ${participant.guestSessionId.trim()}`;
  }

  return 'Guest player';
}

function toDisplayName({ participant, playerAccountModel }) {
  if (typeof participant?.playerLabel === 'string' && participant.playerLabel.trim().length > 0) {
    return participant.playerLabel.trim();
  }

  const normalizedDisplayName =
    typeof participant?.displayName === 'string' && participant.displayName.trim().length > 0
      ? participant.displayName.trim()
      : null;
  const normalizedAccountId =
    typeof participant?.accountId === 'string' && participant.accountId.trim().length > 0
      ? participant.accountId.trim()
      : null;

  if (normalizedAccountId) {
    const account = playerAccountModel.findById(normalizedAccountId);
    const username =
      typeof account?.username === 'string' && account.username.trim().length > 0
        ? account.username.trim()
        : null;

    // Avoid leaking internal account ids to the UI when the match runtime stored them as display names.
    if (username && (!normalizedDisplayName || normalizedDisplayName === normalizedAccountId)) {
      return username;
    }
  }

  if (normalizedDisplayName) {
    return normalizedDisplayName;
  }

  if (participant?.role === 'guest_user') {
    if (typeof participant?.guestSessionId === 'string' && participant.guestSessionId.trim().length > 0) {
      return toGuestLabel(participant);
    }

    if (typeof participant?.participantId === 'string' && participant.participantId.trim().length > 0) {
      return participant.participantId.trim();
    }

    return toGuestLabel(participant);
  }

  if (typeof participant?.participantId === 'string' && participant.participantId.trim().length > 0) {
    return participant.participantId.trim();
  }

  return 'Registered player';
}

function normalizeUnavailableParticipantIds(unavailableByMatchId, matchId) {
  const rawValue = unavailableByMatchId?.[matchId];

  if (rawValue instanceof Set) {
    return new Set([...rawValue].map((entry) => String(entry)));
  }

  if (Array.isArray(rawValue)) {
    return new Set(rawValue.map((entry) => String(entry)));
  }

  return new Set();
}

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function normalizeRatingsMatchMode(matchMode) {
  return matchMode === 'ranked' ? 'ranked' : 'non_ranked';
}

/**
 * Create one match-participant-ratings repository.
 * @param {{
 *   clock: { now: () => Date },
 *   guestSessionModel?: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchRuntimeService: ReturnType<import('../../services/validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   playerAccountModel: ReturnType<import('../../models/player-account.js').createPlayerAccountModel>,
 *   playerCompetitiveProfileModel: ReturnType<import('../../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   testControls?: {
 *     matchParticipantRatingsRequestFailuresRemainingByMatchId?: Record<string, number>,
 *     matchParticipantRatingsResponseDelayMsByMatchId?: Record<string, number>,
 *     matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId?: Record<string, string[] | Set<string>>
 *   }
 * }} options
 */
export function createMatchParticipantRatingsRepository({
  clock,
  guestSessionModel = {
    findById() {
      return null;
    }
  },
  matchRuntimeService,
  playerAccountModel,
  playerCompetitiveProfileModel,
  testControls = {}
}) {
  const requestsById = new Map();
  const attemptsByRequestId = new Map();
  const latestPanelStateByViewerKey = new Map();
  const panelStatesByRequestId = new Map();
  const retrySequenceByViewerKey = new Map();

  async function applyConfiguredDelay(matchId) {
    const delayMilliseconds = testControls.matchParticipantRatingsResponseDelayMsByMatchId?.[matchId];

    if (typeof delayMilliseconds === 'number' && delayMilliseconds > 0) {
      await sleep(delayMilliseconds);
    }
  }

  function readMatchContext(matchId) {
    const match = matchRuntimeService.getMatch(matchId);
    if (!match) {
      throw readMatchNotFound(matchId);
    }

    return match;
  }

  return {
    async consumeConfiguredRequestFailure(matchId) {
      await applyConfiguredDelay(matchId);

      const failuresByMatchId = testControls.matchParticipantRatingsRequestFailuresRemainingByMatchId;
      if (
        failuresByMatchId &&
        typeof failuresByMatchId[matchId] === 'number' &&
        failuresByMatchId[matchId] > 0
      ) {
        failuresByMatchId[matchId] -= 1;
        return {
          reason: 'rating_service_unavailable'
        };
      }

      return null;
    },
    getCurrentMatchContext(matchId) {
      const match = readMatchContext(matchId);

      return {
        guestParticipationAllowed: match.guestParticipationAllowed !== false,
        matchId: match.matchId,
        matchMode: normalizeRatingsMatchMode(match.matchMode),
        phase: match.phase ?? (match.status === 'active' ? 'in_match' : 'pre_match'),
        privacyRestricted: Boolean(match.privacyRestricted),
        status: match.status
      };
    },
    getLatestPanelState(viewerKey) {
      const panelState = latestPanelStateByViewerKey.get(viewerKey);
      return panelState ? cloneValue(panelState) : null;
    },
    getRetrySequence(viewerKey) {
      return retrySequenceByViewerKey.get(viewerKey) ?? 0;
    },
    listAttempts(requestId) {
      return [...(attemptsByRequestId.get(requestId) ?? [])].map(cloneValue);
    },
    listPanelStates() {
      return [...panelStatesByRequestId.values()].map(cloneValue);
    },
    listRequests() {
      return [...requestsById.values()].map(cloneValue);
    },
    async listRosterParticipants(matchId) {
      await applyConfiguredDelay(matchId);

      const match = readMatchContext(matchId);
      return (match.participants ?? []).map((participant) => ({
        accountId: participant.accountId ?? null,
        displayName: toDisplayName({
          participant,
          playerAccountModel
        }),
        guestSessionId: participant.guestSessionId ?? null,
        isConnected: participant.isConnected !== false,
        participantId: participant.participantId,
        role: participant.role
      }));
    },
    loadRatingRecord({ accountId = null, guestSessionId = null } = {}) {
      if (typeof accountId === 'string' && accountId.trim().length > 0) {
        const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
        if (profile) {
          return {
            accountId,
            eloRating: Number(profile.eloRating),
            initializedAt: profile.initializedAt
          };
        }
      }

      if (typeof guestSessionId === 'string' && guestSessionId.trim().length > 0) {
        const guestSession = guestSessionModel.findById(guestSessionId);
        if (!guestSession) {
          return null;
        }

        const guestProfile = guestSession.playerState?.sessionCompetitiveProfile;

        return {
          eloRating:
            typeof guestProfile?.eloRating === 'number' && Number.isFinite(guestProfile.eloRating)
              ? Number(guestProfile.eloRating)
              : DEFAULT_MATCHMAKING_ELO,
          guestSessionId,
          initializedAt: guestProfile?.initializedAt ?? guestSession.createdAt ?? null
        };
      }

      return null;
    },
    normalizeViewerKey({ matchId, participantId }) {
      return `${matchId}::${participantId}`;
    },
    resetRetrySequence(viewerKey) {
      retrySequenceByViewerKey.delete(viewerKey);
    },
    saveAttempt(attempt) {
      const existingAttempts = attemptsByRequestId.get(attempt.requestId) ?? [];
      existingAttempts.push(cloneValue(attempt));
      attemptsByRequestId.set(attempt.requestId, existingAttempts);
      return cloneValue(attempt);
    },
    savePanelState({ panelState, viewerKey }) {
      const clonedPanelState = cloneValue(panelState);
      latestPanelStateByViewerKey.set(viewerKey, clonedPanelState);
      panelStatesByRequestId.set(panelState.requestId, clonedPanelState);
      return cloneValue(clonedPanelState);
    },
    saveRequest(requestRecord) {
      requestsById.set(requestRecord.requestId, cloneValue(requestRecord));
      return cloneValue(requestRecord);
    },
    setRetrySequence(viewerKey, nextSequence) {
      retrySequenceByViewerKey.set(viewerKey, nextSequence);
      return nextSequence;
    },
    getTemporarilyUnavailableParticipantIds(matchId) {
      return normalizeUnavailableParticipantIds(
        testControls.matchParticipantRatingsTemporarilyUnavailableParticipantIdsByMatchId,
        matchId
      );
    },
    getTimestamp() {
      return clock.now().toISOString();
    }
  };
}
