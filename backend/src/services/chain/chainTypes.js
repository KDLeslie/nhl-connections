/* Purpose: Normalize chain-history DTOs for API responses and realtime payloads. */

export const CHAIN_COLLAPSE_THRESHOLD = 50;

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeGameType(value) {
  return value === 'playoff' || value === 'regular_season' ? value : null;
}

function normalizeValidationDetail(detail) {
  if (!detail || typeof detail !== 'object') {
    return null;
  }

  const normalized = {
    gameType: normalizeGameType(detail.gameType),
    seasonRange: normalizeOptionalString(detail.seasonRange),
    source: normalizeOptionalString(detail.source),
    teamName: normalizeOptionalString(detail.teamName)
  };

  if (!normalized.teamName && !normalized.seasonRange && !normalized.gameType) {
    return null;
  }

  return normalized;
}

function normalizeSupportingExplanationRecord(record) {
  if (!record || typeof record !== 'object') {
    return null;
  }

  const normalized = {
    explanationText: normalizeOptionalString(record.explanationText),
    gameType: normalizeGameType(record.gameType),
    isPrimary: record.isPrimary === true,
    numStrikes: Number.isInteger(record.numStrikes) ? Math.max(0, Math.min(3, record.numStrikes)) : undefined,
    seasonLabel: normalizeOptionalString(record.seasonLabel),
    teamDisplayName: normalizeOptionalString(record.teamDisplayName),
    teamId: normalizeOptionalString(record.teamId)
  };

  if (
    !normalized.explanationText &&
    !normalized.gameType &&
    !normalized.seasonLabel &&
    !normalized.teamDisplayName &&
    !normalized.teamId
  ) {
    return null;
  }

  return normalized;
}

function normalizeExplanationDetail(detail) {
  if (!detail || typeof detail !== 'object') {
    return null;
  }

  const supportingRecords = Array.isArray(detail.supportingRecords)
    ? detail.supportingRecords
      .map((record) => normalizeSupportingExplanationRecord(record))
      .filter((record) => record !== null)
    : [];
  const transparencyWarning = normalizeOptionalString(detail.transparencyWarning);

  if (supportingRecords.length === 0 && !transparencyWarning) {
    return null;
  }

  return {
    supportingRecords,
    transparencyWarning
  };
}

/**
 * Create one normalized chain entry DTO.
 * @param {{
 *   displayName: string,
 *   entryId: string,
 *   orderIndex: number,
 *   playerId: string,
 *   submittedAt: string,
 *   submittedByParticipantId?: string | null,
 *   validationDetail?: {
 *     gameType?: string | null,
 *     seasonRange?: string | null,
 *     source?: string | null,
 *     teamName?: string | null
 *   } | null,
 *   explanationDetail?: {
 *     supportingRecords?: Array<{
 *       explanationText?: string | null,
 *       gameType?: 'playoff' | 'regular_season' | null,
 *       isPrimary?: boolean,
 *       numStrikes?: number,
 *       seasonLabel?: string | null,
 *       teamDisplayName?: string | null,
 *       teamId?: string | null
 *     }>,
 *     transparencyWarning?: string | null
 *   } | null,
 *   validationDetailId?: string | null
 * }} input
 */
export function createChainEntryDto(input) {
  assertNonEmptyString(input.displayName, 'displayName');
  assertNonEmptyString(input.entryId, 'entryId');
  assertNonEmptyString(input.playerId, 'playerId');
  assertNonEmptyString(input.submittedAt, 'submittedAt');

  if (!Number.isInteger(input.orderIndex) || input.orderIndex < 0) {
    throw new TypeError('orderIndex must be a non-negative integer.');
  }

  const validationDetail = normalizeValidationDetail(input.validationDetail);
  const explanationDetail = normalizeExplanationDetail(input.explanationDetail);

  return {
    displayName: input.displayName.trim(),
    entryId: input.entryId.trim(),
    explanationDetail,
    orderIndex: input.orderIndex,
    playerId: input.playerId.trim(),
    submittedAt: input.submittedAt,
    submittedByParticipantId: normalizeOptionalString(input.submittedByParticipantId),
    validationDetail,
    validationDetailId:
      validationDetail === null
        ? null
        : normalizeOptionalString(input.validationDetailId) ?? input.entryId.trim()
  };
}

/**
 * Create one normalized chain snapshot DTO.
 * @param {{
 *   entries: Array<ReturnType<typeof createChainEntryDto> | Record<string, unknown>>,
 *   lastUpdatedAt: string,
 *   matchId: string,
 *   version: number
 * }} input
 */
export function createChainStateDto(input) {
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.lastUpdatedAt, 'lastUpdatedAt');

  if (!Number.isInteger(input.version) || input.version < 0) {
    throw new TypeError('version must be a non-negative integer.');
  }

  if (!Array.isArray(input.entries)) {
    throw new TypeError('entries must be an array.');
  }

  return {
    entries: input.entries
      .map((entry) => createChainEntryDto(entry))
      .sort((left, right) => left.orderIndex - right.orderIndex),
    lastUpdatedAt: input.lastUpdatedAt,
    matchId: input.matchId.trim(),
    version: input.version
  };
}
