/* Purpose: Build authoritative chain snapshots for read-only chain-history views and resync. */

import { ApiError } from '../../api/error-handler.js';
import { createChainStateDto } from './chainTypes.js';

function parseOrderIndexFromEntryId(chainEntryId) {
  if (typeof chainEntryId !== 'string') {
    return null;
  }

  const matched = /^chain-entry-(\d+)$/u.exec(chainEntryId.trim());
  if (!matched) {
    return null;
  }

  return Number(matched[1]);
}

function toDisplayName(playerRelationshipRepository, playerId) {
  const playerRecord = playerRelationshipRepository.findCanonicalPlayer(playerId);

  if (typeof playerRecord?.displayName === 'string' && playerRecord.displayName.trim().length > 0) {
    return playerRecord.displayName.trim();
  }

  return playerId;
}

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeGameType(value) {
  return value === 'playoff' || value === 'regular_season' ? value : null;
}

function createConnectionUsageKey({ seasonLabel, teamId }) {
  const normalizedTeamId = normalizeOptionalString(teamId);
  const normalizedSeasonLabel = normalizeOptionalString(seasonLabel);

  if (!normalizedTeamId || !normalizedSeasonLabel) {
    return null;
  }

  return `${normalizedTeamId.toLowerCase()}::${normalizedSeasonLabel.toLowerCase()}`;
}

function formatGameType(gameType) {
  return gameType.replace('_', ' ');
}

function buildExplanationText({
  gameType,
  seasonLabel,
  teamDisplayName,
  teamId
}) {
  if (!gameType || !seasonLabel || (!teamDisplayName && !teamId)) {
    return null;
  }

  const teamLabel = teamDisplayName ?? teamId;
  return `Connection accepted: both players were teammates on ${teamLabel} during the ${seasonLabel} ${formatGameType(
    gameType
  )}.`;
}

function toValidationDetail(connectionMetadata) {
  const metadata = connectionMetadata?.primaryMetadata;
  if (!metadata || typeof metadata !== 'object') {
    return null;
  }

  const teamName =
    typeof metadata.teamDisplayName === 'string' && metadata.teamDisplayName.trim().length > 0
      ? metadata.teamDisplayName.trim()
      : null;
  const seasonRange =
    typeof metadata.seasonLabel === 'string' && metadata.seasonLabel.trim().length > 0
      ? metadata.seasonLabel.trim()
      : null;
  const gameType =
    metadata.gameType === 'playoff' || metadata.gameType === 'regular_season'
      ? metadata.gameType
      : null;

  if (!teamName && !seasonRange && !gameType) {
    return null;
  }

  return {
    gameType,
    seasonRange,
    source: 'connection_metadata',
    teamName
  };
}

function toExplanationRecord(record) {
  if (!record || typeof record !== 'object') {
    return null;
  }

  const gameType = normalizeGameType(record.gameType);
  const seasonLabel = normalizeOptionalString(record.seasonLabel);
  const teamDisplayName = normalizeOptionalString(record.teamDisplayName);
  const teamId = normalizeOptionalString(record.teamId);
  const explanationText =
    normalizeOptionalString(record.explanationText) ??
    buildExplanationText({
      gameType,
      seasonLabel,
      teamDisplayName,
      teamId
    });

  if (!explanationText && !gameType && !seasonLabel && !teamDisplayName && !teamId) {
    return null;
  }

  return {
    explanationText,
    gameType,
    isPrimary: record.isPrimary === true,
    numStrikes: 0,
    seasonLabel,
    teamDisplayName,
    teamId
  };
}

function toExplanationDetailFromStoredRecord(storedExplanationRecord) {
  if (!storedExplanationRecord || typeof storedExplanationRecord !== 'object') {
    return null;
  }

  const supportingRecords = Array.isArray(storedExplanationRecord.supportingRecords)
    ? storedExplanationRecord.supportingRecords
      .map((record) => toExplanationRecord(record))
      .filter((record) => record !== null)
      .sort((left, right) => Number(right.isPrimary) - Number(left.isPrimary))
    : [];
  const transparencyWarning = normalizeOptionalString(storedExplanationRecord.warningRecord?.warningText);

  if (supportingRecords.length === 0 && !transparencyWarning) {
    return null;
  }

  return {
    supportingRecords,
    transparencyWarning
  };
}

function toExplanationDetailFromLivePayload({
  liveExplanation,
  storedMetadataRecord
}) {
  const supportingRecords = [];
  const primaryExplanation = liveExplanation?.primaryExplanation;

  if (primaryExplanation && typeof primaryExplanation === 'object') {
    const primaryRecord = toExplanationRecord({
      explanationText: primaryExplanation.explanationText,
      gameType: primaryExplanation.gameType,
      isPrimary: true,
      seasonLabel: primaryExplanation.seasonLabel,
      teamDisplayName: primaryExplanation.teamDisplayName,
      teamId: primaryExplanation.teamId
    });

    if (primaryRecord) {
      supportingRecords.push(primaryRecord);
    }
  }

  const alternateContexts = Array.isArray(storedMetadataRecord?.alternateContexts)
    ? storedMetadataRecord.alternateContexts
    : [];
  for (const alternateContext of alternateContexts) {
    const alternateRecord = toExplanationRecord({
      explanationText: null,
      gameType: alternateContext?.gameType,
      isPrimary: false,
      seasonLabel: alternateContext?.seasonLabel,
      teamDisplayName: alternateContext?.teamDisplayName,
      teamId: alternateContext?.teamId
    });

    if (alternateRecord) {
      supportingRecords.push(alternateRecord);
    }
  }

  const transparencyWarning = normalizeOptionalString(liveExplanation?.transparencyWarning);

  if (supportingRecords.length === 0 && !transparencyWarning) {
    return null;
  }

  return {
    supportingRecords,
    transparencyWarning
  };
}

function getStoredRecordSafe(service, submissionId) {
  if (!service || typeof service.getStoredRecord !== 'function') {
    return null;
  }

  try {
    return service.getStoredRecord(submissionId);
  } catch {
    return null;
  }
}

function getAcceptedSubmissions(match) {
  return Object.values(match.submissions ?? {}).filter((submission) => submission?.outcome === 'accepted');
}

function applyCumulativeStrikeCountsByOrder(metadataByOrderIndex) {
  const runningCounts = new Map();
  const orderedIndexes = [...metadataByOrderIndex.keys()].sort((left, right) => left - right);

  for (const orderIndex of orderedIndexes) {
    const metadata = metadataByOrderIndex.get(orderIndex);
    const connectionUsageKeys = metadata.connectionUsageKeys;
    const explanationDetail = metadata?.explanationDetail;
    const countedKeysForEntry = new Set();

    for (const key of connectionUsageKeys) {
      if (typeof key !== 'string' || key.length === 0 || countedKeysForEntry.has(key)) {
        continue;
      }

      countedKeysForEntry.add(key);
      runningCounts.set(key, (runningCounts.get(key) ?? 0) + 1);
    }

    if (!explanationDetail || !Array.isArray(explanationDetail.supportingRecords)) {
      continue;
    }

    for (const record of explanationDetail.supportingRecords) {
      const key = createConnectionUsageKey({
        seasonLabel: record?.seasonLabel,
        teamId: record?.teamId
      });

      if (!key || countedKeysForEntry.has(key)) {
        continue;
      }

      countedKeysForEntry.add(key);
      runningCounts.set(key, (runningCounts.get(key) ?? 0) + 1);
    }

    const supportingRecords = explanationDetail.supportingRecords.map((record) => {
      const key = createConnectionUsageKey({
        seasonLabel: record?.seasonLabel,
        teamId: record?.teamId
      });

      if (!key) {
        return {
          ...record,
          numStrikes: 0
        };
      }

      return {
        ...record,
        numStrikes: runningCounts.get(key)
      };
    });

    metadataByOrderIndex.set(orderIndex, {
      ...metadata,
      explanationDetail: {
        ...explanationDetail,
        supportingRecords
      }
    });
  }
}

/**
 * Create authoritative chain snapshots for API and realtime projection flows.
 * @param {{
 *   clock: { now: () => Date },
 *   connectionExplanationService?: ReturnType<import('../connectionExplanationService.js').createConnectionExplanationService> | null,
 *   connectionMetadataService?: ReturnType<import('../connectionMetadataService.js').createConnectionMetadataService> | null,
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createChainSnapshotService({
  clock,
  connectionExplanationService = null,
  connectionMetadataService = null,
  matchRuntimeService,
  playerRelationshipRepository
}) {
  return {
    getSnapshot({ actor = null, matchId, participantId = null }) {
      const match = matchRuntimeService.getMatch(matchId);
      if (!match) {
        throw new ApiError({
          errorCode: 'chain_snapshot_not_found',
          message: 'No authoritative chain exists for this match.',
          status: 404
        });
      }

      if (actor && participantId) {
        matchRuntimeService.authorizeParticipantActor({
          actor,
          matchId,
          participantId
        });
      }

      const acceptedSubmissions = getAcceptedSubmissions(match);
      const metadataByOrderIndex = new Map();

      for (const submission of acceptedSubmissions) {
        const responseBody = submission.response?.body ?? {};
        const acceptedPlayerId =
          typeof responseBody.canonicalPlayerId === 'string' ? responseBody.canonicalPlayerId : null;
        const resolvedOrderIndex =
          parseOrderIndexFromEntryId(responseBody.chainEntryId) ??
          (acceptedPlayerId ? match.chainPlayerIds.indexOf(acceptedPlayerId) : -1);

        if (!Number.isInteger(resolvedOrderIndex) || resolvedOrderIndex <= 0) {
          continue;
        }

        const storedMetadataRecord = getStoredRecordSafe(
          connectionMetadataService,
          submission.submissionId
        );
        const explanationDetail =
          toExplanationDetailFromStoredRecord(
            getStoredRecordSafe(connectionExplanationService, submission.submissionId)
          ) ??
          toExplanationDetailFromLivePayload({
            liveExplanation: responseBody.connectionExplanation,
            storedMetadataRecord
          });
        const validationDetail = toValidationDetail(responseBody.connectionMetadata);
        const submittedAt =
          typeof submission.receivedAt === 'string' && submission.receivedAt.trim().length > 0
            ? submission.receivedAt
            : match.createdAt;
        const connectionUsageKeys = [];
        const metadataSourceRecords = [
          storedMetadataRecord?.snapshot,
          ...(Array.isArray(storedMetadataRecord?.alternateContexts)
            ? storedMetadataRecord.alternateContexts
            : [])
        ];
        for (const metadataRecord of metadataSourceRecords) {
          const key = createConnectionUsageKey({
            seasonLabel: metadataRecord?.seasonLabel,
            teamId: metadataRecord?.teamId
          });

          connectionUsageKeys.push(key);
        }

        metadataByOrderIndex.set(resolvedOrderIndex, {
          connectionUsageKeys,
          entryId:
            typeof responseBody.chainEntryId === 'string' && responseBody.chainEntryId.trim().length > 0
              ? responseBody.chainEntryId.trim()
              : `chain-entry-${resolvedOrderIndex}`,
          submittedAt,
          submittedByParticipantId:
            typeof submission.participantId === 'string' && submission.participantId.trim().length > 0
              ? submission.participantId
              : null,
          explanationDetail,
          validationDetail,
          validationDetailId: validationDetail ? submission.submissionId : null
        });
      }
      applyCumulativeStrikeCountsByOrder(metadataByOrderIndex);

      const createdAt =
        typeof match.createdAt === 'string' && match.createdAt.trim().length > 0
          ? match.createdAt
          : clock.now().toISOString();
      const entries = (match.chainPlayerIds ?? []).map((playerId, orderIndex) => {
        const metadata = metadataByOrderIndex.get(orderIndex);

        return {
          displayName: toDisplayName(playerRelationshipRepository, playerId),
          entryId: metadata?.entryId ?? `chain-entry-${orderIndex}`,
          explanationDetail: metadata?.explanationDetail ?? null,
          orderIndex,
          playerId,
          submittedAt: metadata?.submittedAt ?? createdAt,
          submittedByParticipantId: metadata?.submittedByParticipantId ?? null,
          validationDetail: metadata?.validationDetail ?? null,
          validationDetailId: metadata?.validationDetailId ?? null
        };
      });

      const sortedAcceptedTimestamps = acceptedSubmissions
        .map((submission) => submission.receivedAt)
        .filter((timestamp) => typeof timestamp === 'string' && timestamp.trim().length > 0)
        .sort();

      return createChainStateDto({
        entries,
        lastUpdatedAt: sortedAcceptedTimestamps.at(-1) ?? createdAt,
        matchId,
        version: Number.isInteger(match.turnSequence) ? match.turnSequence : entries.length
      });
    }
  };
}
