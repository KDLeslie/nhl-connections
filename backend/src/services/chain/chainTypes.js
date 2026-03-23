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

function normalizeValidationDetail(detail) {
  if (!detail || typeof detail !== 'object') {
    return null;
  }

  const normalized = {
    gameType: normalizeOptionalString(detail.gameType),
    seasonRange: normalizeOptionalString(detail.seasonRange),
    source: normalizeOptionalString(detail.source),
    teamName: normalizeOptionalString(detail.teamName)
  };

  if (!normalized.teamName && !normalized.seasonRange && !normalized.gameType) {
    return null;
  }

  return normalized;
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

  return {
    displayName: input.displayName.trim(),
    entryId: input.entryId.trim(),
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
