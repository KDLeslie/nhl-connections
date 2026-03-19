/* Purpose: Validate and normalize UC-38 source records before they can influence publication. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    const error = new Error(`${fieldName} must be a non-empty string.`);
    error.code = 'malformed_source_record';
    throw error;
  }
}

function normalizeRelationshipId(record) {
  const playerIds = [record.playerAId.trim(), record.playerBId.trim()].sort();
  return [
    playerIds[0],
    playerIds[1],
    record.supportingTeamId.trim(),
    record.supportingSeasonLabel.trim(),
    record.supportingGameType.trim()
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

        const playerADisplayName = normalizeOptionalName(record, 'playerADisplayName', 'playerAName');
        const playerBDisplayName = normalizeOptionalName(record, 'playerBDisplayName', 'playerBName');

        return {
          changedAt: record.changedAt.trim(),
          playerAId: record.playerAId.trim(),
          ...(playerADisplayName ? { playerADisplayName } : {}),
          playerBId: record.playerBId.trim(),
          ...(playerBDisplayName ? { playerBDisplayName } : {}),
          relationshipId: normalizeRelationshipId(record),
          removed: record.removed === true,
          supportingGameId: record.supportingGameId.trim(),
          supportingGameType: record.supportingGameType.trim(),
          supportingSeasonLabel: record.supportingSeasonLabel.trim(),
          supportingTeamId: record.supportingTeamId.trim()
        };
      });
    }
  };
}
