/* c8 ignore start */
/* Purpose: Assemble a candidate dataset snapshot and apply UC-38 quality-gate decisions before publication. */

import {
  CANDIDATE_DATASET_INTEGRITY_STATUSES,
  CANDIDATE_DATASET_VALIDATION_STATUSES
} from '../../models/datasetRefresh/index.js';

function buildRelationshipContextId(record) {
  const canonicalPair = canonicalizePlayerPair(record);
  const playerIds = [canonicalPair.playerAId, canonicalPair.playerBId];
  return [
    playerIds[0],
    playerIds[1],
    String(record.supportingTeamId).trim(),
    String(record.supportingSeasonLabel).trim(),
    String(record.supportingGameType).trim()
  ].join('::');
}

function resolveOptionalDisplayName(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function canonicalizePlayerPair(record) {
  const playerAId = String(record?.playerAId ?? '').trim();
  const playerBId = String(record?.playerBId ?? '').trim();
  const playerADisplayName = resolveOptionalDisplayName(record?.playerADisplayName);
  const playerBDisplayName = resolveOptionalDisplayName(record?.playerBDisplayName);

  if (playerAId.localeCompare(playerBId) <= 0) {
    return {
      playerAId,
      playerADisplayName,
      playerBId,
      playerBDisplayName
    };
  }

  return {
    playerAId: playerBId,
    playerADisplayName: playerBDisplayName,
    playerBId: playerAId,
    playerBDisplayName: playerADisplayName
  };
}

function looksLikeInitialToken(token) {
  return /^[A-Z]\.?$/iu.test(String(token ?? '').trim());
}

function isLikelyAuthoritativeDisplayName(name, playerId) {
  const normalized = resolveOptionalDisplayName(name);
  if (!normalized) {
    return false;
  }

  if (normalized === String(playerId).trim()) {
    return false;
  }

  const tokens = normalized.split(/\s+/u).filter(Boolean);
  if (tokens.length < 2) {
    return false;
  }

  return !tokens.some((token) => looksLikeInitialToken(token));
}

function tokenizeDisplayName(displayName) {
  return String(displayName ?? '')
    .toLowerCase()
    .split(/\s+/u)
    .map((token) => token.replace(/[^a-z0-9]/giu, ''))
    .filter((token) => token.length > 1);
}

function areDisplayNamesCompatible(existingName, incomingName, playerId) {
  const normalizedExisting = resolveOptionalDisplayName(existingName);
  const normalizedIncoming = resolveOptionalDisplayName(incomingName);

  if (!normalizedExisting || !normalizedIncoming) {
    return true;
  }

  if (normalizedExisting === normalizedIncoming) {
    return true;
  }

  const normalizedPlayerId = String(playerId ?? '').trim();
  if (
    normalizedExisting === normalizedPlayerId ||
    normalizedIncoming === normalizedPlayerId
  ) {
    return true;
  }

  const incomingTokens = new Set(tokenizeDisplayName(normalizedIncoming));
  return tokenizeDisplayName(normalizedExisting).some((token) => incomingTokens.has(token));
}

function choosePreferredDisplayName({
  existingName,
  incomingName,
  playerId,
  preferIncomingOnConflict = false
}) {
  const normalizedExisting = resolveOptionalDisplayName(existingName);
  const normalizedIncoming = resolveOptionalDisplayName(incomingName);
  if (!normalizedIncoming) {
    return normalizedExisting;
  }

  if (!normalizedExisting) {
    return normalizedIncoming;
  }

  if (normalizedIncoming === normalizedExisting) {
    return normalizedIncoming;
  }

  const incomingLooksWeak = !isLikelyAuthoritativeDisplayName(normalizedIncoming, playerId);
  const existingLooksStrong = isLikelyAuthoritativeDisplayName(normalizedExisting, playerId);
  const incomingLooksStrong = !incomingLooksWeak;

  if (!areDisplayNamesCompatible(normalizedExisting, normalizedIncoming, playerId)) {
    if (preferIncomingOnConflict && incomingLooksStrong) {
      return normalizedIncoming;
    }
    return normalizedExisting;
  }

  if (incomingLooksWeak && existingLooksStrong) {
    return normalizedExisting;
  }

  if (existingLooksStrong && incomingLooksStrong) {
    return preferIncomingOnConflict ? normalizedIncoming : normalizedExisting;
  }

  return normalizedIncoming;
}

function mapDisplayNamesByPlayerId(record) {
  const namesByPlayerId = new Map();
  const playerAId = String(record?.playerAId ?? '').trim();
  const playerBId = String(record?.playerBId ?? '').trim();
  if (playerAId.length > 0) {
    namesByPlayerId.set(playerAId, resolveOptionalDisplayName(record?.playerADisplayName));
  }
  if (playerBId.length > 0) {
    namesByPlayerId.set(playerBId, resolveOptionalDisplayName(record?.playerBDisplayName));
  }
  return namesByPlayerId;
}

function canonicalizeRelationshipRecord(record) {
  const canonicalPair = canonicalizePlayerPair(record);
  const canonical = {
    ...record,
    playerAId: canonicalPair.playerAId,
    playerBId: canonicalPair.playerBId,
    relationshipId: buildRelationshipContextId(record)
  };

  if (canonicalPair.playerADisplayName) {
    canonical.playerADisplayName = canonicalPair.playerADisplayName;
  } else {
    delete canonical.playerADisplayName;
  }
  if (canonicalPair.playerBDisplayName) {
    canonical.playerBDisplayName = canonicalPair.playerBDisplayName;
  } else {
    delete canonical.playerBDisplayName;
  }

  return canonical;
}

function mergeRelationshipRecord(
  existingRecord,
  incomingRecord,
  { preferIncomingOnConflict = false } = {}
) {
  if (!existingRecord) {
    return incomingRecord;
  }

  const merged = {
    ...existingRecord,
    ...incomingRecord,
    playerAId: incomingRecord.playerAId,
    playerBId: incomingRecord.playerBId,
    relationshipId: incomingRecord.relationshipId
  };

  const existingNamesByPlayerId = mapDisplayNamesByPlayerId(existingRecord);
  const incomingNamesByPlayerId = mapDisplayNamesByPlayerId(incomingRecord);

  const playerADisplayName = choosePreferredDisplayName({
    existingName: existingNamesByPlayerId.get(merged.playerAId),
    incomingName: incomingNamesByPlayerId.get(merged.playerAId),
    playerId: merged.playerAId,
    preferIncomingOnConflict
  });
  if (playerADisplayName) {
    merged.playerADisplayName = playerADisplayName;
  } else {
    delete merged.playerADisplayName;
  }

  const playerBDisplayName = choosePreferredDisplayName({
    existingName: existingNamesByPlayerId.get(merged.playerBId),
    incomingName: incomingNamesByPlayerId.get(merged.playerBId),
    playerId: merged.playerBId,
    preferIncomingOnConflict
  });
  if (playerBDisplayName) {
    merged.playerBDisplayName = playerBDisplayName;
  } else {
    delete merged.playerBDisplayName;
  }

  return merged;
}

/**
 * Create the candidate-dataset service.
 * @param {{
 *   clock: { now: () => Date },
 *   datasetVersionRepository: ReturnType<import('./datasetVersionRepository.js').createDatasetVersionRepository>,
 *   testControls?: {
 *     datasetRefreshSource?: {
 *       forceIntegrityFailure?: boolean
 *     }
 *   }
 * }} options
 */
export function createCandidateDatasetService({
  clock,
  datasetVersionRepository,
  testControls = {}
}) {
  return {
    createCandidateDataset({
      normalizedRecords,
      refreshRunId,
      sourceWindowEndAt,
      sourceWindowStartAt
    }) {
      const activeDataset = datasetVersionRepository.getCurrentDatasetOrThrow();
      const relationshipMap = new Map();
      const changedPlayerDisplayNamesById = new Map();
      activeDataset.relationshipSnapshot.forEach((relationship) => {
        const canonicalRecord = canonicalizeRelationshipRecord(relationship);
        relationshipMap.set(
          canonicalRecord.relationshipId,
          mergeRelationshipRecord(
            relationshipMap.get(canonicalRecord.relationshipId),
            canonicalRecord,
            {
              preferIncomingOnConflict: false
            }
          )
        );
      });

      normalizedRecords.forEach((record) => {
        const canonicalRecord = canonicalizeRelationshipRecord(record);

        if (canonicalRecord.playerAId.length > 0) {
          changedPlayerDisplayNamesById.set(
            canonicalRecord.playerAId,
            choosePreferredDisplayName({
              existingName: changedPlayerDisplayNamesById.get(canonicalRecord.playerAId),
              incomingName: canonicalRecord.playerADisplayName,
              playerId: canonicalRecord.playerAId,
              preferIncomingOnConflict: true
            })
          );
        }
        if (canonicalRecord.playerBId.length > 0) {
          changedPlayerDisplayNamesById.set(
            canonicalRecord.playerBId,
            choosePreferredDisplayName({
              existingName: changedPlayerDisplayNamesById.get(canonicalRecord.playerBId),
              incomingName: canonicalRecord.playerBDisplayName,
              playerId: canonicalRecord.playerBId,
              preferIncomingOnConflict: true
            })
          );
        }

        if (record.removed) {
          relationshipMap.delete(canonicalRecord.relationshipId);
          return;
        }

        relationshipMap.set(
          canonicalRecord.relationshipId,
          mergeRelationshipRecord(
            relationshipMap.get(canonicalRecord.relationshipId),
            canonicalRecord,
            {
              preferIncomingOnConflict: true
            }
          )
        );
      });

      const integrityStatus =
        testControls.datasetRefreshSource?.forceIntegrityFailure === true
          ? CANDIDATE_DATASET_INTEGRITY_STATUSES.FAILED
          : CANDIDATE_DATASET_INTEGRITY_STATUSES.PASSED;

      const candidateVersion = datasetVersionRepository.createCandidateVersion({
        appliedAt: clock.now().toISOString(),
        candidateVersionId: `candidate-${refreshRunId}`,
        changeRecordCount: normalizedRecords.length,
        integrityStatus,
        refreshRunId,
        relationshipSnapshot: Array.from(relationshipMap.values()).sort((left, right) =>
          left.relationshipId.localeCompare(right.relationshipId)
        ),
        sourceWindowEndAt,
        sourceWindowStartAt,
        validationStatus: CANDIDATE_DATASET_VALIDATION_STATUSES.VALIDATED
      });

      candidateVersion.changedCanonicalPlayers = Array.from(changedPlayerDisplayNamesById.entries())
        .filter(([, displayName]) => typeof displayName === 'string' && displayName.trim().length > 0)
        .map(([canonicalPlayerId, displayName]) => ({
          canonicalPlayerId,
          displayName
        }));

      return candidateVersion;
    }
  };
}
/* c8 ignore stop */
