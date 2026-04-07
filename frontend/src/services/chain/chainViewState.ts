/* Purpose: Define chain-history UI state and normalization helpers for the read-only chain panel. */

export const CHAIN_COLLAPSE_THRESHOLD = 50;

export type ChainResyncStatus = 'error' | 'idle' | 'resyncing';

export interface ChainValidationDetail {
  gameType: 'playoff' | 'regular_season' | null;
  seasonRange: string | null;
  source: string | null;
  teamName: string | null;
}

export interface ChainSupportingExplanationRecord {
  explanationText: string | null;
  gameType: 'playoff' | 'regular_season' | null;
  isPrimary: boolean;
  numStrikes?: number;
  seasonLabel: string | null;
  teamDisplayName: string | null;
  teamId: string | null;
}

export interface ChainExplanationDetail {
  supportingRecords: ChainSupportingExplanationRecord[];
  transparencyWarning: string | null;
}

export interface ChainEntryView {
  displayName: string;
  entryId: string;
  explanationDetail: ChainExplanationDetail | null;
  orderIndex: number;
  playerId: string;
  submittedAt: string;
  submittedByParticipantId: string | null;
  validationDetail: ChainValidationDetail | null;
  validationDetailId: string | null;
}

export interface ChainStateSnapshot {
  entries: ChainEntryView[];
  lastUpdatedAt: string;
  matchId: string;
  version: number;
}

export interface ChainViewState {
  chain: ChainStateSnapshot;
  collapseThreshold: number;
  errorMessage: string | null;
  resyncStatus: ChainResyncStatus;
}

function normalizeOptionalString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeValidationDetail(detail: unknown): ChainValidationDetail | null {
  if (!detail || typeof detail !== 'object') {
    return null;
  }

  const normalized: ChainValidationDetail = {
    gameType:
      (detail as { gameType?: unknown }).gameType === 'playoff' ||
      (detail as { gameType?: unknown }).gameType === 'regular_season'
        ? ((detail as { gameType: 'playoff' | 'regular_season' }).gameType)
        : null,
    seasonRange: normalizeOptionalString((detail as { seasonRange?: unknown }).seasonRange),
    source: normalizeOptionalString((detail as { source?: unknown }).source),
    teamName: normalizeOptionalString((detail as { teamName?: unknown }).teamName)
  };

  if (!normalized.teamName && !normalized.seasonRange && !normalized.gameType) {
    return null;
  }

  return normalized;
}

function normalizeSupportingExplanationRecord(
  record: unknown
): ChainSupportingExplanationRecord | null {
  if (!record || typeof record !== 'object') {
    return null;
  }

  const normalized: ChainSupportingExplanationRecord = {
    explanationText: normalizeOptionalString((record as { explanationText?: unknown }).explanationText),
    gameType:
      (record as { gameType?: unknown }).gameType === 'playoff' ||
      (record as { gameType?: unknown }).gameType === 'regular_season'
        ? ((record as { gameType: 'playoff' | 'regular_season' }).gameType)
        : null,
    isPrimary: (record as { isPrimary?: unknown }).isPrimary === true,
    numStrikes: Number.isInteger((record as { numStrikes?: unknown }).numStrikes)
      ? Math.max(0, Math.min(3, Number((record as { numStrikes: number }).numStrikes)))
      : undefined,
    seasonLabel: normalizeOptionalString((record as { seasonLabel?: unknown }).seasonLabel),
    teamDisplayName: normalizeOptionalString((record as { teamDisplayName?: unknown }).teamDisplayName),
    teamId: normalizeOptionalString((record as { teamId?: unknown }).teamId)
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

function normalizeExplanationDetail(detail: unknown): ChainExplanationDetail | null {
  if (!detail || typeof detail !== 'object') {
    return null;
  }

  const supportingRecords = Array.isArray((detail as { supportingRecords?: unknown[] }).supportingRecords)
    ? (detail as { supportingRecords: unknown[] }).supportingRecords
      .map((record) => normalizeSupportingExplanationRecord(record))
      .filter((record): record is ChainSupportingExplanationRecord => record !== null)
      .sort((left, right) => Number(right.isPrimary) - Number(left.isPrimary))
    : [];
  const transparencyWarning = normalizeOptionalString((detail as { transparencyWarning?: unknown }).transparencyWarning);

  if (supportingRecords.length === 0 && !transparencyWarning) {
    return null;
  }

  return {
    supportingRecords,
    transparencyWarning
  };
}

function normalizeChainEntry(entry: Partial<ChainEntryView>, index: number): ChainEntryView {
  return {
    displayName:
      typeof entry.displayName === 'string' && entry.displayName.trim().length > 0
        ? entry.displayName.trim()
        : entry.playerId ?? `Unknown Player ${index}`,
    entryId:
      typeof entry.entryId === 'string' && entry.entryId.trim().length > 0
        ? entry.entryId.trim()
        : `chain-entry-${index}`,
    explanationDetail: normalizeExplanationDetail(entry.explanationDetail),
    orderIndex: Number.isInteger(entry.orderIndex) ? Number(entry.orderIndex) : index,
    playerId:
      typeof entry.playerId === 'string' && entry.playerId.trim().length > 0
        ? entry.playerId.trim()
        : `player-${index}`,
    submittedAt:
      typeof entry.submittedAt === 'string' && entry.submittedAt.trim().length > 0
        ? entry.submittedAt
        : new Date(0).toISOString(),
    submittedByParticipantId: normalizeOptionalString(entry.submittedByParticipantId),
    validationDetail: normalizeValidationDetail(entry.validationDetail),
    validationDetailId: normalizeOptionalString(entry.validationDetailId)
  };
}

/**
 * Normalize incoming snapshot data for deterministic UI rendering.
 */
export function normalizeChainSnapshot(snapshot: Partial<ChainStateSnapshot>): ChainStateSnapshot {
  const entries = Array.isArray(snapshot.entries)
    ? snapshot.entries.map((entry, index) => normalizeChainEntry(entry, index))
    : [];

  return {
    entries: entries.sort((left, right) => left.orderIndex - right.orderIndex),
    lastUpdatedAt:
      typeof snapshot.lastUpdatedAt === 'string' && snapshot.lastUpdatedAt.trim().length > 0
        ? snapshot.lastUpdatedAt
        : new Date(0).toISOString(),
    matchId:
      typeof snapshot.matchId === 'string' && snapshot.matchId.trim().length > 0
        ? snapshot.matchId.trim()
        : 'unknown-match',
    version:
      Number.isInteger(snapshot.version) && Number(snapshot.version) >= 0
        ? Number(snapshot.version)
        : 0
  };
}

/**
 * Create the default chain view state.
 */
export function createInitialChainViewState(
  overrides: Partial<ChainViewState> = {}
): ChainViewState {
  const chain = normalizeChainSnapshot(overrides.chain ?? {});

  return {
    chain,
    collapseThreshold:
      Number.isInteger(overrides.collapseThreshold) && Number(overrides.collapseThreshold) > 0
        ? Number(overrides.collapseThreshold)
        : CHAIN_COLLAPSE_THRESHOLD,
    errorMessage: overrides.errorMessage ?? null,
    resyncStatus: overrides.resyncStatus ?? 'idle'
  };
}

/**
 * Return whether older chain entries should be collapsed.
 */
export function shouldCollapseEntries(entries: ChainEntryView[], collapseThreshold = CHAIN_COLLAPSE_THRESHOLD): boolean {
  return entries.length > collapseThreshold;
}
