/* c8 ignore start */
/* Purpose: Publish validated UC-38 datasets safely or preserve the last known good fallback when blocked. */

import { createCanonicalPlayerRecord } from '../../models/canonical-player-record.js';
import { DAILY_REFRESH_TRIGGER_TYPES } from '../../models/datasetRefresh/index.js';
import { normalizePlayerName } from '../../models/normalized-player-record.js';
import { createTeammateRelationshipRecord } from '../../models/teammate-relationship-record.js';

function mapSnapshotRecordToRelationship({ datasetVersionId, occurredAt, snapshotRecord }) {
  return createTeammateRelationshipRecord({
    batchId: `refresh-publish::${datasetVersionId}`,
    lastQueryReadyAt: occurredAt,
    lastValidatedFromSourceAt: occurredAt,
    playerAId: snapshotRecord.playerAId,
    playerBId: snapshotRecord.playerBId,
    relationshipId: snapshotRecord.relationshipId,
    sourceSnapshotId: datasetVersionId,
    supportingGameId: snapshotRecord.supportingGameId,
    supportingGameType: snapshotRecord.supportingGameType,
    supportingSeasonLabel: snapshotRecord.supportingSeasonLabel,
    supportingTeamId: snapshotRecord.supportingTeamId
  });
}

function normalizeOptionalDisplayName(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function looksLikeInitialToken(token) {
  return /^[A-Z]\.?$/iu.test(String(token ?? '').trim());
}

function isLikelyAuthoritativeDisplayName(displayName, playerId) {
  if (!displayName) {
    return false;
  }

  if (displayName === String(playerId).trim()) {
    return false;
  }

  const tokens = displayName.split(/\s+/u).filter(Boolean);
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
  const normalizedExisting = normalizeOptionalDisplayName(existingName);
  const normalizedIncoming = normalizeOptionalDisplayName(incomingName);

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

function chooseDisplayName(
  existingName,
  incomingName,
  playerId,
  { preferIncomingOnConflict = false } = {}
) {
  const normalizedExisting = normalizeOptionalDisplayName(existingName);
  const normalizedIncoming = normalizeOptionalDisplayName(incomingName);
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

/**
 * Create the dataset-publication service.
 * @param {{
 *   clock: { now: () => Date },
 *   datasetVersionRepository: ReturnType<import('./datasetVersionRepository.js').createDatasetVersionRepository>,
 *   playerRelationshipRepository?: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   refreshFailureAlertService: ReturnType<import('./refreshFailureAlertService.js').createRefreshFailureAlertService>
 * }} options
 */
export function createDatasetPublicationService({
  clock,
  datasetVersionRepository,
  playerRelationshipRepository,
  refreshFailureAlertService
}) {
  return {
    getActiveDataset() {
      return datasetVersionRepository.getCurrentDatasetOrThrow();
    },
    markFallbackDatasetActive() {
      return datasetVersionRepository.markCurrentDatasetAsLastKnownGood();
    },
    async publishCandidate({ candidateVersion, refreshRunId, refreshRunTriggerType, sourceCutoffAt }) {
      if (candidateVersion.integrityStatus === 'failed') {
        const error = new Error('The candidate dataset failed integrity checks.');
        error.code = 'candidate_integrity_failed';
        throw error;
      }

      const snapshotForPublication = Array.isArray(candidateVersion.relationshipSnapshot)
        ? candidateVersion.relationshipSnapshot
        : null;

      const publishedDataset = datasetVersionRepository.publishCandidate({
        candidateVersionId: candidateVersion.candidateVersionId,
        candidateRelationshipSnapshot: snapshotForPublication,
        datasetVersionId: `dataset-${refreshRunId}`,
        publishedAt: clock.now().toISOString(),
        publishedFromRefreshRunId: refreshRunId,
        sourceCutoffAt
      });

      const relationshipSnapshot = snapshotForPublication ?? publishedDataset.relationshipSnapshot;
      const hasChangedCanonicalPlayers = Array.isArray(candidateVersion.changedCanonicalPlayers);
      const changedCanonicalPlayers = hasChangedCanonicalPlayers
        ? candidateVersion.changedCanonicalPlayers
        : [];

      if (playerRelationshipRepository) {
        const occurredAt = publishedDataset.publishedAt;
        const playersById = new Map();
        if (hasChangedCanonicalPlayers) {
          changedCanonicalPlayers.forEach(({ canonicalPlayerId, displayName }) => {
            const playerId = String(canonicalPlayerId ?? '').trim();
            if (playerId.length === 0) {
              return;
            }

            const current = playersById.get(playerId) ?? {
              canonicalPlayerId: playerId,
              displayName: null
            };
            playersById.set(playerId, {
              ...current,
              displayName: chooseDisplayName(current.displayName, displayName, playerId)
            });
          });
        } else {
          relationshipSnapshot.forEach((snapshotRecord) => {
            const pairs = [
              {
                canonicalPlayerId: snapshotRecord.playerAId,
                displayName: snapshotRecord.playerADisplayName
              },
              {
                canonicalPlayerId: snapshotRecord.playerBId,
                displayName: snapshotRecord.playerBDisplayName
              }
            ];

            pairs.forEach(({ canonicalPlayerId, displayName }) => {
              const playerId = String(canonicalPlayerId ?? '').trim();
              if (playerId.length === 0) {
                return;
              }

              const current = playersById.get(playerId) ?? {
                canonicalPlayerId: playerId,
                displayName: null
              };
              playersById.set(playerId, {
                ...current,
                displayName: chooseDisplayName(current.displayName, displayName, playerId)
              });
            });
          });
        }

        playersById.forEach((snapshotPlayer) => {
          if (!snapshotPlayer.displayName) {
            return;
          }

          const existingPlayer = playerRelationshipRepository.findCanonicalPlayer(
            snapshotPlayer.canonicalPlayerId
          );
          const displayName = chooseDisplayName(
            existingPlayer?.displayName,
            snapshotPlayer.displayName,
            snapshotPlayer.canonicalPlayerId,
            {
              preferIncomingOnConflict: true
            }
          );
          /* c8 ignore next 3 -- defensive fallback; upstream aggregation normalizes display names */
          if (!displayName) {
            return;
          }

          if (existingPlayer?.displayName === displayName) {
            return;
          }

          playerRelationshipRepository.upsertCanonicalPlayer(
            createCanonicalPlayerRecord({
              canonicalPlayerId: snapshotPlayer.canonicalPlayerId,
              displayName,
              lastGraphWriteAt: occurredAt,
              lastSourceUpdateAt: occurredAt,
              normalizedName: normalizePlayerName(displayName),
              sourceAttributes: existingPlayer?.sourceAttributes ?? {},
              status: existingPlayer?.status ?? 'active'
            })
          );
        });

        const relationshipRecords = relationshipSnapshot.map((snapshotRecord) =>
          mapSnapshotRecordToRelationship({
            datasetVersionId: publishedDataset.datasetVersionId,
            occurredAt,
            snapshotRecord
          })
        );

        if (refreshRunTriggerType === DAILY_REFRESH_TRIGGER_TYPES.SCHEDULED_DAILY) {
          if (typeof playerRelationshipRepository.upsertTeammateRelationships === 'function') {
            playerRelationshipRepository.upsertTeammateRelationships(relationshipRecords);
          } else {
            relationshipRecords.forEach((relationshipRecord) => {
              playerRelationshipRepository.upsertTeammateRelationship(relationshipRecord);
            });
          }

          if (typeof playerRelationshipRepository.commitQueryReadySnapshot === 'function') {
            playerRelationshipRepository.commitQueryReadySnapshot({ occurredAt });
          }
        } else {
          playerRelationshipRepository.replaceActiveRelationships({
            occurredAt,
            relationshipRecords
          });
        }
        await playerRelationshipRepository.waitForIdle();
      }

      refreshFailureAlertService.resolveOpenAlerts();
      return publishedDataset;
    }
  };
}
/* c8 ignore stop */
