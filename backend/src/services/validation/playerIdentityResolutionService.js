/* Purpose: Resolve submitted player names to one canonical NHL identity before evidence validation. */
import { VALIDATION_READ_MODES } from '../../models/relationship-update-batch.js';
import { getTeamDisplayNameById } from './nhlTeamDirectory.js';

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function parseSeasonStart(seasonLabel) {
  const normalizedSeasonLabel = normalizeOptionalString(seasonLabel);
  if (!normalizedSeasonLabel) {
    return Number.NEGATIVE_INFINITY;
  }

  const firstYearMatch = normalizedSeasonLabel.match(/\d{4}/u);
  return firstYearMatch ? Number(firstYearMatch[0]) : Number.NEGATIVE_INFINITY;
}

function compareContextualEvidence(left, right) {
  const seasonComparison = parseSeasonStart(right?.supportingSeasonLabel) - parseSeasonStart(left?.supportingSeasonLabel);
  if (seasonComparison !== 0) {
    return seasonComparison;
  }

  const leftTeamId = normalizeOptionalString(left?.supportingTeamId) ?? '';
  const rightTeamId = normalizeOptionalString(right?.supportingTeamId) ?? '';
  if (leftTeamId !== rightTeamId) {
    return leftTeamId.localeCompare(rightTeamId);
  }

  const leftGameType = normalizeOptionalString(left?.supportingGameType) ?? '';
  const rightGameType = normalizeOptionalString(right?.supportingGameType) ?? '';
  if (leftGameType !== rightGameType) {
    return leftGameType.localeCompare(rightGameType);
  }

  return (normalizeOptionalString(left?.supportingGameId) ?? '').localeCompare(
    normalizeOptionalString(right?.supportingGameId) ?? ''
  );
}

function resolveTeamDisplayNameFromEvidence(evidenceRecord) {
  const teamId = normalizeOptionalString(evidenceRecord?.supportingTeamId);
  const teamDisplayNameFromId = getTeamDisplayNameById(teamId);
  if (teamDisplayNameFromId) {
    return teamDisplayNameFromId;
  }

  const sourceTeamDisplayName = normalizeOptionalString(evidenceRecord?.sourceAttributes?.teamDisplayName);
  if (sourceTeamDisplayName) {
    return sourceTeamDisplayName;
  }

  const sourceTeamAbbrev = normalizeOptionalString(evidenceRecord?.sourceAttributes?.teamAbbrev);
  if (sourceTeamAbbrev) {
    return sourceTeamAbbrev;
  }

  return null;
}

function normalizePlayerSearchText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Create the UC-35 player identity-resolution service.
 * @param {{
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createPlayerIdentityResolutionService({
  playerRelationshipRepository
}) {
  const IDENTITY_INDEX_TTL_MS = 10_000;
  let cachedIdentityIndex = null;
  let cachedIdentityIndexBuiltAtMs = 0;
  let cachedIdentityIndexRevisions = null;

  function readSearchRevisions() {
    if (typeof playerRelationshipRepository.getSearchRevisions !== 'function') {
      return null;
    }

    const revisions = playerRelationshipRepository.getSearchRevisions();
    if (!revisions || typeof revisions !== 'object') {
      return null;
    }

    return {
      canonicalPlayersRevision: Number.isInteger(revisions.canonicalPlayersRevision)
        ? revisions.canonicalPlayersRevision
        : null,
      relationshipsRevision: Number.isInteger(revisions.relationshipsRevision)
        ? revisions.relationshipsRevision
        : null
    };
  }

  function revisionsMatch(left, right) {
    if (!left || !right) {
      return false;
    }

    return (
      left.canonicalPlayersRevision === right.canonicalPlayersRevision &&
      left.relationshipsRevision === right.relationshipsRevision
    );
  }

  function addPlayerToNameIndex(playersByNormalizedName, normalizedName, player) {
    if (!normalizedName) {
      return;
    }

    const existingPlayers = playersByNormalizedName.get(normalizedName) ?? [];
    if (existingPlayers.some((existingPlayer) => existingPlayer.canonicalPlayerId === player.canonicalPlayerId)) {
      return;
    }

    existingPlayers.push(player);
    playersByNormalizedName.set(normalizedName, existingPlayers);
  }

  function buildIdentityIndex() {
    const playersByCanonicalId = new Map();
    const playersByNormalizedName = new Map();
    const canonicalPlayers = playerRelationshipRepository.listCanonicalPlayers();

    for (const player of canonicalPlayers) {
      const canonicalPlayerId = normalizeOptionalString(player?.canonicalPlayerId);
      if (!canonicalPlayerId) {
        continue;
      }

      playersByCanonicalId.set(canonicalPlayerId, player);
      addPlayerToNameIndex(
        playersByNormalizedName,
        normalizePlayerSearchText(player?.normalizedName),
        player
      );
      addPlayerToNameIndex(
        playersByNormalizedName,
        normalizePlayerSearchText(player?.displayName),
        player
      );
    }

    return {
      playersByCanonicalId,
      playersByNormalizedName
    };
  }

  function readIdentityIndex() {
    const nowMs = Date.now();
    const currentRevisions = readSearchRevisions();
    const revisionsUnchanged = currentRevisions
      ? revisionsMatch(cachedIdentityIndexRevisions, currentRevisions)
      : true;
    if (
      cachedIdentityIndex &&
      nowMs - cachedIdentityIndexBuiltAtMs < IDENTITY_INDEX_TTL_MS &&
      revisionsUnchanged
    ) {
      return cachedIdentityIndex;
    }

    cachedIdentityIndex = buildIdentityIndex();
    cachedIdentityIndexBuiltAtMs = nowMs;
    cachedIdentityIndexRevisions = currentRevisions;
    return cachedIdentityIndex;
  }

  function resolveCandidateContext(currentPlayerId, candidatePlayerId) {
    const [playerAId, playerBId] = [currentPlayerId, candidatePlayerId].sort();
    const evidenceRecords = playerRelationshipRepository.findRelationshipEvidence({
      playerAId,
      playerBId,
      readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    });
    if (evidenceRecords.length === 0) {
      return {
        hasRelationshipEvidence: false,
        seasonLabel: undefined,
        teamDisplayName: undefined
      };
    }

    const strongestEvidence = [...evidenceRecords].sort(compareContextualEvidence)[0];
    return {
      hasRelationshipEvidence: true,
      seasonLabel: normalizeOptionalString(strongestEvidence?.supportingSeasonLabel) ?? undefined,
      teamDisplayName: resolveTeamDisplayNameFromEvidence(strongestEvidence) ?? undefined
    };
  }

  function toCandidateProjection(player, candidateContext) {
    return {
      canonicalPlayerId: player.canonicalPlayerId,
      birthYear: Number.isInteger(player.sourceAttributes?.birthYear)
        ? player.sourceAttributes.birthYear
        : undefined,
      displayName: player.displayName,
      normalizedName: player.normalizedName,
      position:
        typeof player.sourceAttributes?.position === 'string'
          ? player.sourceAttributes.position
          : undefined,
      seasonLabel:
        (typeof player.sourceAttributes?.seasonLabel === 'string'
          ? player.sourceAttributes.seasonLabel
          : undefined) ?? candidateContext.seasonLabel,
      teamDisplayName:
        (typeof player.sourceAttributes?.teamDisplayName === 'string'
          ? player.sourceAttributes.teamDisplayName
          : undefined) ?? candidateContext.teamDisplayName
    };
  }

  return {
    getCanonicalPlayerDisplayName(canonicalPlayerId) {
      const normalizedCanonicalPlayerId = normalizeOptionalString(canonicalPlayerId);
      if (!normalizedCanonicalPlayerId) {
        return null;
      }

      const { playersByCanonicalId } = readIdentityIndex();
      return normalizeOptionalString(playersByCanonicalId.get(normalizedCanonicalPlayerId)?.displayName);
    },
    normalizePlayerSearchText,
    resolveSelectedCanonicalPlayer({
      occurredAt,
      submittedCanonicalPlayerId,
      submittedPlayerText
    }) {
      const normalizedCanonicalPlayerId = normalizeOptionalString(submittedCanonicalPlayerId);
      const normalizedSubmittedText = normalizePlayerSearchText(submittedPlayerText);
      if (!normalizedCanonicalPlayerId) {
        return {
          canonicalPlayerId: '',
          normalizedSubmittedText,
          resolutionStatus: 'not_found'
        };
      }

      const selectedPlayer =
        typeof playerRelationshipRepository.findCanonicalPlayer === 'function'
          ? playerRelationshipRepository.findCanonicalPlayer(normalizedCanonicalPlayerId)
          : readIdentityIndex().playersByCanonicalId.get(normalizedCanonicalPlayerId);
      if (!selectedPlayer) {
        return {
          canonicalPlayerId: normalizedCanonicalPlayerId,
          normalizedSubmittedText,
          resolutionStatus: 'not_found'
        };
      }

      const normalizedPlayerName = normalizePlayerSearchText(selectedPlayer.displayName);
      const normalizedCanonicalName = normalizePlayerSearchText(selectedPlayer.normalizedName);
      const textMatchesSelectedPlayer =
        normalizedSubmittedText.length > 0 &&
        (normalizedSubmittedText === normalizedPlayerName ||
          normalizedSubmittedText === normalizedCanonicalName);

      if (!textMatchesSelectedPlayer) {
        return {
          canonicalPlayerId: normalizedCanonicalPlayerId,
          normalizedSubmittedText,
          resolutionStatus: 'text_mismatch'
        };
      }

      return {
        canonicalPlayerId: normalizedCanonicalPlayerId,
        normalizedSubmittedText,
        resolutionStatus: 'resolved',
        resolvedAt: occurredAt
      };
    },
    resolvePlayerIdentity({ currentPlayerId, occurredAt, submittedPlayerText }) {
      const normalizedSubmittedText = normalizePlayerSearchText(submittedPlayerText);
      const { playersByNormalizedName } = readIdentityIndex();
      const candidateContextByPlayerId = new Map();
      const candidates = (playersByNormalizedName.get(normalizedSubmittedText) ?? []).map((player) => {
          const candidateContext = resolveCandidateContext(currentPlayerId, player.canonicalPlayerId);
          candidateContextByPlayerId.set(player.canonicalPlayerId, candidateContext);

          return toCandidateProjection(player, candidateContext);
        });

      if (candidates.length === 0) {
        return {
          candidatePlayerIds: [],
          normalizedSubmittedText,
          resolutionStatus: 'not_found',
          resolvedAt: occurredAt,
          submittedPlayerText
        };
      }

      if (candidates.length === 1) {
        return {
          candidatePlayerIds: [candidates[0].canonicalPlayerId],
          canonicalPlayerId: candidates[0].canonicalPlayerId,
          normalizedSubmittedText,
          resolutionStatus: 'resolved',
          resolvedAt: occurredAt,
          submittedPlayerText
        };
      }

      const contextualCandidates = candidates.filter(
        (candidate) =>
          candidateContextByPlayerId.get(candidate.canonicalPlayerId)?.hasRelationshipEvidence === true
      );

      if (contextualCandidates.length === 1) {
        return {
          candidatePlayerIds: candidates.map((candidate) => candidate.canonicalPlayerId),
          canonicalPlayerId: contextualCandidates[0].canonicalPlayerId,
          normalizedSubmittedText,
          resolutionStatus: 'resolved',
          resolvedAt: occurredAt,
          submittedPlayerText
        };
      }

      return {
        candidatePlayerIds: candidates.map((candidate) => candidate.canonicalPlayerId),
        candidates,
        normalizedSubmittedText,
        resolutionStatus: 'ambiguous_blocked',
        resolvedAt: occurredAt,
        submittedPlayerText
      };
    }
  };
}
