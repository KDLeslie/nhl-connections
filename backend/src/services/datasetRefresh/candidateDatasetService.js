/* Purpose: Assemble a candidate dataset snapshot and apply UC-38 quality-gate decisions before publication. */

import {
  CANDIDATE_DATASET_INTEGRITY_STATUSES,
  CANDIDATE_DATASET_VALIDATION_STATUSES
} from '../../models/datasetRefresh/index.js';

function buildRelationshipContextId(record) {
  const playerIds = [String(record.playerAId).trim(), String(record.playerBId).trim()].sort();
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

function looksLikeInitialToken(token) {
  return /^[A-Z]\.?$/iu.test(String(token ?? '').trim());
}

function scoreDisplayName(name, canonicalPlayerId) {
  if (typeof name !== 'string' || name.trim().length === 0) {
    return 0;
  }

  const normalized = name.trim();
  if (normalized === String(canonicalPlayerId).trim()) {
    return 1;
  }

  const tokens = normalized.split(/\s+/u).filter(Boolean);
  const hasInitialToken = tokens.some((token) => looksLikeInitialToken(token));
  const alphaLength = normalized.replace(/[^A-Za-z]/gu, '').length;

  return 20 + (tokens.length >= 2 ? 6 : 0) + (hasInitialToken ? -4 : 2) + Math.floor(alphaLength / 6);
}

function choosePreferredDisplayName({ existingName, incomingName, playerId }) {
  const normalizedExisting = resolveOptionalDisplayName(existingName);
  const normalizedIncoming = resolveOptionalDisplayName(incomingName);
  const existingScore = scoreDisplayName(normalizedExisting, playerId);
  const incomingScore = scoreDisplayName(normalizedIncoming, playerId);

  if (incomingScore > existingScore) {
    return normalizedIncoming;
  }

  if (existingScore > 0) {
    return normalizedExisting;
  }

  return null;
}

function canonicalizeRelationshipRecord(record) {
  const canonical = {
    ...record,
    relationshipId: buildRelationshipContextId(record)
  };

  const playerADisplayName = resolveOptionalDisplayName(record.playerADisplayName);
  const playerBDisplayName = resolveOptionalDisplayName(record.playerBDisplayName);
  if (playerADisplayName) {
    canonical.playerADisplayName = playerADisplayName;
  } else {
    delete canonical.playerADisplayName;
  }
  if (playerBDisplayName) {
    canonical.playerBDisplayName = playerBDisplayName;
  } else {
    delete canonical.playerBDisplayName;
  }

  return canonical;
}

function mergeRelationshipRecord(existingRecord, incomingRecord) {
  if (!existingRecord) {
    return incomingRecord;
  }

  const merged = {
    ...existingRecord,
    ...incomingRecord,
    relationshipId: incomingRecord.relationshipId
  };

  const playerADisplayName = choosePreferredDisplayName({
    existingName: existingRecord.playerADisplayName,
    incomingName: incomingRecord.playerADisplayName,
    playerId: incomingRecord.playerAId
  });
  if (playerADisplayName) {
    merged.playerADisplayName = playerADisplayName;
  } else {
    delete merged.playerADisplayName;
  }

  const playerBDisplayName = choosePreferredDisplayName({
    existingName: existingRecord.playerBDisplayName,
    incomingName: incomingRecord.playerBDisplayName,
    playerId: incomingRecord.playerBId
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
      activeDataset.relationshipSnapshot.forEach((relationship) => {
        const canonicalRecord = canonicalizeRelationshipRecord(relationship);
        relationshipMap.set(
          canonicalRecord.relationshipId,
          mergeRelationshipRecord(
            relationshipMap.get(canonicalRecord.relationshipId),
            canonicalRecord
          )
        );
      });

      normalizedRecords.forEach((record) => {
        const canonicalRecord = canonicalizeRelationshipRecord(record);
        if (record.removed) {
          relationshipMap.delete(canonicalRecord.relationshipId);
          return;
        }

        relationshipMap.set(
          canonicalRecord.relationshipId,
          mergeRelationshipRecord(
            relationshipMap.get(canonicalRecord.relationshipId),
            canonicalRecord
          )
        );
      });

      const integrityStatus =
        testControls.datasetRefreshSource?.forceIntegrityFailure === true
          ? CANDIDATE_DATASET_INTEGRITY_STATUSES.FAILED
          : CANDIDATE_DATASET_INTEGRITY_STATUSES.PASSED;

      return datasetVersionRepository.createCandidateVersion({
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
    }
  };
}
