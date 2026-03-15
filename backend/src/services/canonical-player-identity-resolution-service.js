/* Purpose: Isolate duplicate or conflicting identities before graph writes become authoritative. */

import {
  FAILED_RETRY_STATUSES,
  createFailedRelationshipRecord
} from '../models/failed-relationship-record.js';

function createConflictFailureRecord({ batchId, occurredAt, relationshipRecord }) {
  return createFailedRelationshipRecord({
    affectedPlayerIds: [relationshipRecord.playerAId, relationshipRecord.playerBId],
    batchId,
    failedRecordId: `${batchId}::identity_conflict::${relationshipRecord.supportingGameId}`,
    failureReason: 'identity_conflict',
    lastAttemptAt: occurredAt,
    relationshipRecord,
    retryStatus: FAILED_RETRY_STATUSES.MANUAL_INTERVENTION_REQUIRED
  });
}

/**
 * Create the canonical identity-resolution service.
 */
export function createCanonicalPlayerIdentityResolutionService() {
  return {
    isolateConflictedRecords({ batchId, occurredAt, playerRecords, relationshipRecords }) {
      const conflictingPlayerIds = new Set();
      const playersById = new Map();
      const playerIdsByNormalizedName = new Map();

      playerRecords.forEach((playerRecord) => {
        const existing = playersById.get(playerRecord.canonicalPlayerId);
        if (
          existing &&
          (existing.displayName !== playerRecord.displayName ||
            existing.normalizedName !== playerRecord.normalizedName)
        ) {
          conflictingPlayerIds.add(playerRecord.canonicalPlayerId);
        }

        playersById.set(playerRecord.canonicalPlayerId, playerRecord);

        const matchingPlayerIds =
          playerIdsByNormalizedName.get(playerRecord.normalizedName) ?? new Set();
        matchingPlayerIds.add(playerRecord.canonicalPlayerId);
        playerIdsByNormalizedName.set(playerRecord.normalizedName, matchingPlayerIds);
      });

      playerIdsByNormalizedName.forEach((playerIds) => {
        if (playerIds.size > 1) {
          playerIds.forEach((playerId) => conflictingPlayerIds.add(playerId));
        }
      });

      const failedRecords = [];
      const safeRelationshipRecords = [];

      relationshipRecords.forEach((relationshipRecord) => {
        if (
          conflictingPlayerIds.has(relationshipRecord.playerAId) ||
          conflictingPlayerIds.has(relationshipRecord.playerBId)
        ) {
          failedRecords.push(
            createConflictFailureRecord({
              batchId,
              occurredAt,
              relationshipRecord
            })
          );
          return;
        }

        safeRelationshipRecords.push(relationshipRecord);
      });

      return {
        conflictedPlayerIds: [...conflictingPlayerIds].sort(),
        failedRecords,
        safePlayerRecords: playerRecords.filter(
          (playerRecord) => !conflictingPlayerIds.has(playerRecord.canonicalPlayerId)
        ),
        safeRelationshipRecords
      };
    }
  };
}
