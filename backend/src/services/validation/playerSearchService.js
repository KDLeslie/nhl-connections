/* c8 ignore start */
/* Purpose: Reuse the multiplayer player-search ranking for any UI that needs fuzzy NHL player suggestions. */
import { VALIDATION_READ_MODES } from '../../models/relationship-update-batch.js';

const MIN_SEARCH_QUERY_LENGTH = 3;
const SUBSTRING_MATCH_MIN_QUERY_LENGTH = 4;
const COMPACT_EDIT_DISTANCE_MIN_QUERY_LENGTH = 6;
const FUZZY_TOKEN_MATCH_MIN_QUERY_LENGTH = 4;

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

function createCandidateSearchIndex() {
  const entriesByCanonicalPlayerId = new Map();

  function createEntry(candidate) {
    const sourceText =
      typeof candidate?.normalizedName === 'string' && candidate.normalizedName.trim().length > 0
        ? candidate.normalizedName.trim()
        : String(candidate?.displayName ?? candidate?.canonicalPlayerId ?? '');
    const normalizedCandidate = normalizeSearchText(sourceText);

    return {
      candidateTokens: normalizedCandidate.split(' ').filter(Boolean),
      compactCandidate: compactSearchText(normalizedCandidate),
      normalizedCandidate,
      sourceText
    };
  }

  return {
    clear() {
      entriesByCanonicalPlayerId.clear();
    },
    get(candidate) {
      const candidateId = candidate?.canonicalPlayerId;
      if (typeof candidateId !== 'string' || candidateId.trim().length === 0) {
        return createEntry(candidate);
      }

      const key = candidateId.trim();
      const nextSourceText =
        typeof candidate?.normalizedName === 'string' && candidate.normalizedName.trim().length > 0
          ? candidate.normalizedName.trim()
          : String(candidate?.displayName ?? candidateId);
      const cached = entriesByCanonicalPlayerId.get(key);
      if (cached?.sourceText === nextSourceText) {
        return cached;
      }

      const nextEntry = createEntry(candidate);
      entriesByCanonicalPlayerId.set(key, nextEntry);
      return nextEntry;
    }
  };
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

function resolveTokenEditDistanceThreshold(queryTokenLength) {
  if (queryTokenLength <= 4) {
    return 1;
  }

  return 2;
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

function scoreFuzzyTokenMatch(candidateTokens, queryTokens) {
  if (queryTokens.length === 0 || candidateTokens.length === 0) {
    return null;
  }

  const requireDistinctMatches = candidateTokens.length >= queryTokens.length;
  const usedCandidateTokenIndexes = new Set();
  let totalDistance = 0;

  for (const queryToken of queryTokens) {
    const maxDistance = resolveTokenEditDistanceThreshold(queryToken.length);
    let bestDistance = maxDistance + 1;
    let bestTokenIndex = -1;

    for (const [candidateIndex, candidateToken] of candidateTokens.entries()) {
      if (requireDistinctMatches && usedCandidateTokenIndexes.has(candidateIndex)) {
        continue;
      }

      if (Math.abs(candidateToken.length - queryToken.length) > maxDistance) {
        continue;
      }

      const distance = calculateEditDistance(candidateToken, queryToken, maxDistance);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestTokenIndex = candidateIndex;
      }
    }

    if (bestDistance > maxDistance || bestTokenIndex < 0) {
      return null;
    }

    if (requireDistinctMatches) {
      usedCandidateTokenIndexes.add(bestTokenIndex);
    }
    totalDistance += bestDistance;
  }

  return totalDistance;
}

function scoreCompactFuzzyMatch(compactCandidate, compactQuery) {
  if (compactQuery.length < COMPACT_EDIT_DISTANCE_MIN_QUERY_LENGTH) {
    return null;
  }

  const maxDistance = compactQuery.length <= 8 ? 2 : 3;
  if (Math.abs(compactCandidate.length - compactQuery.length) > maxDistance) {
    return null;
  }

  const distance = calculateEditDistance(compactCandidate, compactQuery, maxDistance);
  if (distance > maxDistance) {
    return null;
  }

  return distance;
}

function compareScoredCandidates(left, right) {
  if (left.score.value !== right.score.value) {
    return left.score.value - right.score.value;
  }

  if (left.score.fuzzyDistance !== right.score.fuzzyDistance) {
    return left.score.fuzzyDistance - right.score.fuzzyDistance;
  }

  if (left.score.teammateBoost !== right.score.teammateBoost) {
    return left.score.teammateBoost - right.score.teammateBoost;
  }

  return left.displayName.localeCompare(right.displayName);
}

function insertTopCandidate(candidates, nextCandidate, limit) {
  if (limit <= 0) {
    return;
  }

  const insertAt = candidates.findIndex(
    (existingCandidate) => compareScoredCandidates(nextCandidate, existingCandidate) < 0
  );
  if (insertAt < 0) {
    if (candidates.length < limit) {
      candidates.push(nextCandidate);
    }
    return;
  }

  candidates.splice(insertAt, 0, nextCandidate);
  if (candidates.length > limit) {
    candidates.pop();
  }
}

export function createPlayerSearchService({
  playerRelationshipRepository
}) {
  const candidateSearchIndex = createCandidateSearchIndex();
  const searchCacheState = {
    canonicalPlayers: [],
    canonicalPlayersRevision: null,
    teammateIdsByPlayerId: new Map(),
    teammateRevision: null
  };

  function readSearchRevisions() {
    if (typeof playerRelationshipRepository.getSearchRevisions !== 'function') {
      return null;
    }

    const revisions = playerRelationshipRepository.getSearchRevisions();
    if (!revisions || typeof revisions !== 'object') {
      return null;
    }

    return revisions;
  }

  function readCanonicalPlayersForSearch() {
    const revisions = readSearchRevisions();
    const revision =
      revisions && Number.isInteger(revisions.canonicalPlayersRevision)
        ? revisions.canonicalPlayersRevision
        : null;

    if (revision === null) {
      return playerRelationshipRepository.listCanonicalPlayers();
    }

    if (searchCacheState.canonicalPlayersRevision !== revision) {
      searchCacheState.canonicalPlayers = playerRelationshipRepository.listCanonicalPlayers();
      searchCacheState.canonicalPlayersRevision = revision;
      candidateSearchIndex.clear();
    }

    return searchCacheState.canonicalPlayers;
  }

  function resolveCurrentPlayerTeammateIds(currentPlayerId) {
    if (typeof currentPlayerId !== 'string' || currentPlayerId.trim().length === 0) {
      return new Set();
    }

    const normalizedCurrentPlayerId = currentPlayerId.trim();
    const revisions = readSearchRevisions();
    const relationshipsRevision =
      revisions && Number.isInteger(revisions.relationshipsRevision)
        ? revisions.relationshipsRevision
        : null;
    const canUseTeammateCache = relationshipsRevision !== null;

    if (
      canUseTeammateCache &&
      searchCacheState.teammateRevision !== relationshipsRevision
    ) {
      searchCacheState.teammateIdsByPlayerId.clear();
      searchCacheState.teammateRevision = relationshipsRevision;
    }

    if (
      canUseTeammateCache &&
      searchCacheState.teammateIdsByPlayerId.has(normalizedCurrentPlayerId)
    ) {
      return searchCacheState.teammateIdsByPlayerId.get(normalizedCurrentPlayerId);
    }

    if (typeof playerRelationshipRepository.listTeammateIdsForPlayer === 'function') {
      const teammateIds = new Set(
        playerRelationshipRepository.listTeammateIdsForPlayer({
          playerId: normalizedCurrentPlayerId,
          readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
        })
      );
      if (canUseTeammateCache) {
        searchCacheState.teammateIdsByPlayerId.set(normalizedCurrentPlayerId, teammateIds);
      }
      return teammateIds;
    }

    const teammateIds = new Set();
    playerRelationshipRepository
      .listRelationships({
        includeInactive: false,
        readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
      })
      .forEach((relationship) => {
        if (relationship.playerAId === normalizedCurrentPlayerId) {
          teammateIds.add(relationship.playerBId);
        } else if (relationship.playerBId === normalizedCurrentPlayerId) {
          teammateIds.add(relationship.playerAId);
        }
      });

    if (canUseTeammateCache) {
      searchCacheState.teammateIdsByPlayerId.set(normalizedCurrentPlayerId, teammateIds);
    }
    return teammateIds;
  }

  function scoreCandidate({
    candidate,
    compactQuery,
    currentPlayerTeammateIds,
    queryTokens,
    rawQuery,
    usedPlayerIds
  }) {
    if (
      typeof candidate?.canonicalPlayerId !== 'string' ||
      candidate.canonicalPlayerId.trim().length === 0 ||
      usedPlayerIds.has(candidate.canonicalPlayerId)
    ) {
      return null;
    }

    const candidateId = candidate.canonicalPlayerId.trim();
    const { candidateTokens, compactCandidate, normalizedCandidate } = candidateSearchIndex.get(
      candidate
    );
    if (!normalizedCandidate) {
      return null;
    }

    let primaryScore = null;
    let fuzzyDistance = 0;

    if (normalizedCandidate === rawQuery) {
      primaryScore = 0;
    } else if (compactCandidate === compactQuery) {
      primaryScore = 1;
    } else if (normalizedCandidate.startsWith(rawQuery)) {
      primaryScore = 2;
    } else if (compactCandidate.startsWith(compactQuery)) {
      primaryScore = 3;
    } else if (scoreTokenPrefixMatch(candidateTokens, queryTokens)) {
      primaryScore = 4;
    } else if (
      rawQuery.length >= SUBSTRING_MATCH_MIN_QUERY_LENGTH &&
      scoreTokenSubstringMatch(normalizedCandidate, queryTokens)
    ) {
      primaryScore = 5;
    } else if (compactQuery.length >= FUZZY_TOKEN_MATCH_MIN_QUERY_LENGTH) {
      const tokenDistance = scoreFuzzyTokenMatch(candidateTokens, queryTokens);
      if (tokenDistance !== null) {
        primaryScore = 6;
        fuzzyDistance = tokenDistance;
      } else if (compactCandidate.startsWith(compactQuery[0])) {
        const compactDistance = scoreCompactFuzzyMatch(compactCandidate, compactQuery);
        if (compactDistance !== null) {
          primaryScore = 7;
          fuzzyDistance = compactDistance;
        }
      }
    }

    if (primaryScore === null) {
      return null;
    }

    return {
      fuzzyDistance,
      teammateBoost: currentPlayerTeammateIds.has(candidateId) ? 0 : 1,
      value: primaryScore
    };
  }

  return {
    searchPlayers({
      currentPlayerId,
      limit = 8,
      query,
      usedPlayerIds = []
    }) {
      const normalizedQuery = normalizeSearchText(query);

      if (!normalizedQuery || normalizedQuery.length < MIN_SEARCH_QUERY_LENGTH) {
        return {
          candidates: []
        };
      }

      const compactQuery = compactSearchText(normalizedQuery);
      const queryTokens = normalizedQuery.split(' ').filter(Boolean);
      const normalizedLimit = clampLimit(limit);
      const excludedPlayerIds = new Set(usedPlayerIds);
      const currentPlayerTeammateIds = resolveCurrentPlayerTeammateIds(currentPlayerId);
      const topCandidates = [];

      readCanonicalPlayersForSearch().forEach((candidate) => {
        const score = scoreCandidate({
          candidate,
          compactQuery,
          currentPlayerTeammateIds,
          queryTokens,
          rawQuery: normalizedQuery,
          usedPlayerIds: excludedPlayerIds
        });
        if (!score) {
          return;
        }

        insertTopCandidate(
          topCandidates,
          {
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
          },
          normalizedLimit
        );
      });

      const candidates = topCandidates.map((scoredCandidate) => {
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
/* c8 ignore stop */
