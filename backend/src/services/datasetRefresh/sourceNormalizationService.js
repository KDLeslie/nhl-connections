/* Purpose: Validate and normalize UC-38 source records before they can influence publication. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    const error = new Error(`${fieldName} must be a non-empty string.`);
    error.code = 'malformed_source_record';
    throw error;
  }
}

function normalizeRelationshipId({
  playerAId,
  playerBId,
  supportingGameType,
  supportingSeasonLabel,
  supportingTeamId
}) {
  const playerIds = [playerAId, playerBId].sort();
  return [
    playerIds[0],
    playerIds[1],
    supportingTeamId,
    supportingSeasonLabel,
    supportingGameType
  ].join('::');
}

function normalizeOptionalName(record, ...fieldNames) {
  for (const fieldName of fieldNames) {
    if (typeof record?.[fieldName] === 'string' && record[fieldName].trim().length > 0) {
      return record[fieldName].trim();
    }
  }

  return null;
}

function canonicalizePlayerPair(record) {
  const playerAId = record.playerAId.trim();
  const playerBId = record.playerBId.trim();
  const playerADisplayName = normalizeOptionalName(record, 'playerADisplayName', 'playerAName');
  const playerBDisplayName = normalizeOptionalName(record, 'playerBDisplayName', 'playerBName');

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

/**
 * Create the source-normalization service.
 */
export function createSourceNormalizationService() {
  return {
    normalizeRecords(records) {
      if (!Array.isArray(records)) {
        const error = new Error('records must be an array.');
        error.code = 'malformed_source_payload';
        throw error;
      }

      return records.map((record) => {
        assertNonEmptyString(record.changedAt, 'changedAt');
        assertNonEmptyString(record.playerAId, 'playerAId');
        assertNonEmptyString(record.playerBId, 'playerBId');
        assertNonEmptyString(record.supportingGameId, 'supportingGameId');
        assertNonEmptyString(record.supportingGameType, 'supportingGameType');
        assertNonEmptyString(record.supportingSeasonLabel, 'supportingSeasonLabel');
        assertNonEmptyString(record.supportingTeamId, 'supportingTeamId');

        if (record.playerAId.trim() === record.playerBId.trim()) {
          const error = new Error('playerAId and playerBId must be different.');
          error.code = 'malformed_source_record';
          throw error;
        }

        const supportingGameId = record.supportingGameId.trim();
        const supportingGameType = record.supportingGameType.trim();
        const supportingSeasonLabel = record.supportingSeasonLabel.trim();
        const supportingTeamId = record.supportingTeamId.trim();
        const canonicalPair = canonicalizePlayerPair(record);

        return {
          changedAt: record.changedAt.trim(),
          playerAId: canonicalPair.playerAId,
          ...(canonicalPair.playerADisplayName ? { playerADisplayName: canonicalPair.playerADisplayName } : {}),
          playerBId: canonicalPair.playerBId,
          ...(canonicalPair.playerBDisplayName ? { playerBDisplayName: canonicalPair.playerBDisplayName } : {}),
          relationshipId: normalizeRelationshipId({
            playerAId: canonicalPair.playerAId,
            playerBId: canonicalPair.playerBId,
            supportingGameType,
            supportingSeasonLabel,
            supportingTeamId
          }),
          removed: record.removed === true,
          supportingGameId,
          supportingGameType,
          supportingSeasonLabel,
          supportingTeamId
        };
      });
    }
  };
}
