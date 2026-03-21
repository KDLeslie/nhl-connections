/* Purpose: Expose presentation-ready turn state and fuzzy player suggestions for active-match clients. */
import { ApiError } from '../../api/error-handler.js';

function clampLimit(rawLimit, fallback = 8, max = 20) {
  const parsed = Number(rawLimit);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

function compactSearchText(value) {
  return value.replace(/\s+/gu, '');
}

function toPlayerDisplayName(player, fallbackId) {
  if (typeof player?.displayName === 'string' && player.displayName.trim().length > 0) {
    return player.displayName.trim();
  }

  return fallbackId;
}

function toParticipantLabel(participant) {
  if (typeof participant?.playerLabel === 'string' && participant.playerLabel.trim().length > 0) {
    return participant.playerLabel.trim();
  }

  if (typeof participant?.displayName === 'string' && participant.displayName.trim().length > 0) {
    return participant.displayName.trim();
  }

  if (
    typeof participant?.participantId === 'string' &&
    participant.participantId.trim().length > 0
  ) {
    return participant.participantId.trim();
  }

  return 'Unknown player';
}

function scoreTokenPrefixMatch(candidateTokens, queryTokens) {
  if (queryTokens.length === 0) {
    return false;
  }

  return queryTokens.every((queryToken) =>
    candidateTokens.some((candidateToken) => candidateToken.startsWith(queryToken))
  );
}

function scoreTokenSubstringMatch(normalizedCandidate, queryTokens) {
  if (queryTokens.length === 0) {
    return false;
  }

  return queryTokens.every((queryToken) => normalizedCandidate.includes(queryToken));
}

function calculateEditDistance(left, right, maxDistance = 2) {
  if (left === right) {
    return 0;
  }

  if (Math.abs(left.length - right.length) > maxDistance) {
    return maxDistance + 1;
  }

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = new Array(right.length + 1).fill(0);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    current[0] = leftIndex;
    let rowMinimum = current[0];

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        previous[rightIndex] + 1,
        current[rightIndex - 1] + 1,
        previous[rightIndex - 1] + substitutionCost
      );
      rowMinimum = Math.min(rowMinimum, current[rightIndex]);
    }

    if (rowMinimum > maxDistance) {
      return maxDistance + 1;
    }

    for (let index = 0; index <= right.length; index += 1) {
      previous[index] = current[index];
    }
  }

  return previous[right.length];
}

/**
 * Create read models for active turn state and fuzzy-search player suggestions.
 * @param {{
 *   lobbyRepository?: { getLobby: (lobbyId: string) => Record<string, unknown> | null },
 *   matchRuntimeService: ReturnType<import('./matchRuntimeService.js').createMatchRuntimeService>,
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createMatchTurnStateService({
  lobbyRepository = {
    getLobby() {
      return null;
    }
  },
  matchRuntimeService,
  playerRelationshipRepository
}) {
  function assertAuthorizedMatch({ actor, matchId, participantId }) {
    matchRuntimeService.authorizeParticipantActor({
      actor,
      matchId,
      participantId
    });

    const match = matchRuntimeService.getMatch(matchId);
    if (!match) {
      throw new ApiError({
        errorCode: 'match_not_found',
        message: `No active match exists for ${matchId}.`,
        status: 404
      });
    }

    return match;
  }

  function findCanonicalPlayer(canonicalPlayerId) {
    if (typeof canonicalPlayerId !== 'string' || canonicalPlayerId.trim().length === 0) {
      return null;
    }

    return playerRelationshipRepository.findCanonicalPlayer(canonicalPlayerId.trim());
  }

  function resolvePlayerSummary(canonicalPlayerId) {
    if (typeof canonicalPlayerId !== 'string' || canonicalPlayerId.trim().length === 0) {
      return null;
    }

    const normalizedPlayerId = canonicalPlayerId.trim();
    const player = findCanonicalPlayer(normalizedPlayerId);

    return {
      canonicalPlayerId: normalizedPlayerId,
      displayName: toPlayerDisplayName(player, normalizedPlayerId)
    };
  }

  function resolveParticipantLabels(matchId) {
    const lobby = lobbyRepository.getLobby(matchId);
    const participantLabels = new Map();

    for (const participant of lobby?.participants ?? []) {
      if (
        typeof participant?.participantId === 'string' &&
        participant.participantId.trim().length > 0
      ) {
        participantLabels.set(participant.participantId, toParticipantLabel(participant));
      }
    }

    return participantLabels;
  }

  function hasRelationshipEvidence(currentPlayerId, candidatePlayerId) {
    if (
      typeof currentPlayerId !== 'string' ||
      currentPlayerId.trim().length === 0 ||
      typeof candidatePlayerId !== 'string' ||
      candidatePlayerId.trim().length === 0
    ) {
      return false;
    }

    const [playerAId, playerBId] = [currentPlayerId.trim(), candidatePlayerId.trim()].sort();
    return (
      playerRelationshipRepository.findRelationshipEvidence({
        playerAId,
        playerBId,
        readMode: 'current_query_ready_state'
      }).length > 0
    );
  }

  function scoreCandidate({ candidate, currentPlayerId, queryTokens, rawQuery, usedPlayerIds }) {
    if (
      typeof candidate?.canonicalPlayerId !== 'string' ||
      candidate.canonicalPlayerId.trim().length === 0 ||
      usedPlayerIds.has(candidate.canonicalPlayerId)
    ) {
      return null;
    }

    const normalizedCandidate = normalizeSearchText(
      candidate.normalizedName ?? candidate.displayName ?? candidate.canonicalPlayerId
    );
    if (!normalizedCandidate) {
      return null;
    }

    const candidateTokens = normalizedCandidate.split(' ').filter(Boolean);
    let primaryScore = null;

    if (normalizedCandidate === rawQuery) {
      primaryScore = 0;
    } else if (normalizedCandidate.startsWith(rawQuery)) {
      primaryScore = 1;
    } else if (scoreTokenPrefixMatch(candidateTokens, queryTokens)) {
      primaryScore = 2;
    } else if (scoreTokenSubstringMatch(normalizedCandidate, queryTokens)) {
      primaryScore = 3;
    } else if (
      rawQuery.length >= 5 &&
      calculateEditDistance(compactSearchText(normalizedCandidate), compactSearchText(rawQuery), 2) <=
        2
    ) {
      primaryScore = 4;
    }

    if (primaryScore === null) {
      return null;
    }

    return {
      teammateBoost: hasRelationshipEvidence(currentPlayerId, candidate.canonicalPlayerId) ? 0 : 1,
      value: primaryScore
    };
  }

  return {
    getTurnState({ actor, matchId, participantId, recentLimit = 5 }) {
      const match = assertAuthorizedMatch({
        actor,
        matchId,
        participantId
      });
      const participantLabels = resolveParticipantLabels(matchId);
      const startingPlayerId = match.chainPlayerIds[0] ?? match.currentPlayerId ?? null;
      const acceptedPlayers = match.chainPlayerIds.slice(1);
      const normalizedRecentLimit = clampLimit(recentLimit, 5, 10);

      return {
        currentParticipantId: match.activeTurnParticipantId,
        currentParticipantLabel:
          participantLabels.get(match.activeTurnParticipantId) ?? match.activeTurnParticipantId,
        currentPlayer: resolvePlayerSummary(match.currentPlayerId),
        isCurrentUsersTurn: match.activeTurnParticipantId === participantId,
        participants: match.participants.map((matchParticipant) => ({
          isCurrentTurn: matchParticipant.participantId === match.activeTurnParticipantId,
          participantId: matchParticipant.participantId,
          playerLabel:
            participantLabels.get(matchParticipant.participantId) ?? matchParticipant.participantId
        })),
        recentPlayers: acceptedPlayers
          .slice(-normalizedRecentLimit)
          .reverse()
          .map((canonicalPlayerId, index) => ({
            ...resolvePlayerSummary(canonicalPlayerId),
            relativeOrder: acceptedPlayers.length - index
          })),
        startingPlayer: resolvePlayerSummary(startingPlayerId),
        turnId: match.turnId
      };
    },
    searchPlayers({ actor, limit = 8, matchId, participantId, query }) {
      const match = assertAuthorizedMatch({
        actor,
        matchId,
        participantId
      });
      const normalizedQuery = normalizeSearchText(query);

      if (!normalizedQuery) {
        return {
          candidates: []
        };
      }

      const queryTokens = normalizedQuery.split(' ').filter(Boolean);
      const usedPlayerIds = new Set(match.chainPlayerIds);
      const candidates = playerRelationshipRepository
        .listCanonicalPlayers()
        .map((candidate) => {
          const score = scoreCandidate({
            candidate,
            currentPlayerId: match.currentPlayerId,
            queryTokens,
            rawQuery: normalizedQuery,
            usedPlayerIds
          });

          if (!score) {
            return null;
          }

          return {
            birthYear: Number.isInteger(candidate.sourceAttributes?.birthYear)
              ? candidate.sourceAttributes.birthYear
              : undefined,
            canonicalPlayerId: candidate.canonicalPlayerId,
            displayName: candidate.displayName,
            position:
              typeof candidate.sourceAttributes?.position === 'string'
                ? candidate.sourceAttributes.position
                : undefined,
            score,
            seasonLabel:
              typeof candidate.sourceAttributes?.seasonLabel === 'string'
                ? candidate.sourceAttributes.seasonLabel
                : undefined,
            teamDisplayName:
              typeof candidate.sourceAttributes?.teamDisplayName === 'string'
                ? candidate.sourceAttributes.teamDisplayName
                : undefined
          };
        })
        .filter(Boolean)
        .sort((left, right) => {
          if (left.score.value !== right.score.value) {
            return left.score.value - right.score.value;
          }

          if (left.score.teammateBoost !== right.score.teammateBoost) {
            return left.score.teammateBoost - right.score.teammateBoost;
          }

          return left.displayName.localeCompare(right.displayName);
        })
        .slice(0, clampLimit(limit))
        .map((scoredCandidate) => {
          const candidate = { ...scoredCandidate };
          delete candidate.score;
          return candidate;
        });

      return {
        candidates
      };
    }
  };
}
