/* Purpose: Build authoritative UC-36 connection-metadata snapshot, live-result, and history-entry models. */
import { randomUUID } from 'node:crypto';

function cloneValue(value) {
  return value === null || value === undefined ? value ?? null : structuredClone(value);
}

function normalizeText(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Normalize missing-field values into the canonical UC-36 ordering.
 * @param {string[]} missingFields
 */
export function normalizeMissingMetadataFields(missingFields = []) {
  const orderedFields = ['team', 'season', 'game_type'];

  return orderedFields.filter((fieldName) => missingFields.includes(fieldName));
}

/**
 * Create the persisted accepted-connection metadata snapshot.
 * @param {{
 *   acceptedPlayerId: string,
 *   completenessStatus: 'complete' | 'incomplete',
 *   displayedAt: string,
 *   matchId: string,
 *   metadataSnapshotId?: string,
 *   missingFields?: string[],
 *   seasonLabel?: string | null,
 *   submissionId: string,
 *   teamDisplayName?: string | null,
 *   teamId?: string | null,
 *   transparencyNoticeText?: string | null,
 *   turnId: string,
 *   gameType?: 'playoff' | 'regular_season' | null
 * }} snapshotInput
 */
export function createAcceptedConnectionMetadataSnapshot(snapshotInput) {
  return {
    acceptedPlayerId: snapshotInput.acceptedPlayerId,
    completenessStatus: snapshotInput.completenessStatus,
    displayedAt: snapshotInput.displayedAt,
    gameType: snapshotInput.gameType ?? null,
    matchId: snapshotInput.matchId,
    metadataSnapshotId: snapshotInput.metadataSnapshotId ?? randomUUID(),
    missingFields: normalizeMissingMetadataFields(snapshotInput.missingFields),
    seasonLabel: normalizeText(snapshotInput.seasonLabel),
    submissionId: snapshotInput.submissionId,
    teamDisplayName: normalizeText(snapshotInput.teamDisplayName),
    teamId: normalizeText(snapshotInput.teamId),
    transparencyNoticeText: normalizeText(snapshotInput.transparencyNoticeText),
    turnId: snapshotInput.turnId
  };
}

/**
 * Create the persisted live accepted-metadata result model.
 * @param {{
 *   acceptedPlayerId: string,
 *   alternateContextCount: number,
 *   historyRecorded?: boolean,
 *   liveResultId?: string,
 *   matchId: string,
 *   participantAudience?: 'all_active_participants',
 *   primaryMetadataSnapshotId: string,
 *   publishedAt: string,
 *   submissionId: string,
 *   transparencyNotice?: string | null
 * }} liveResultInput
 */
export function createLiveAcceptedMetadataResult(liveResultInput) {
  return {
    acceptedPlayerId: liveResultInput.acceptedPlayerId,
    alternateContextCount: liveResultInput.alternateContextCount,
    historyRecorded: liveResultInput.historyRecorded ?? true,
    liveResultId: liveResultInput.liveResultId ?? randomUUID(),
    matchId: liveResultInput.matchId,
    participantAudience: liveResultInput.participantAudience ?? 'all_active_participants',
    primaryMetadataSnapshotId: liveResultInput.primaryMetadataSnapshotId,
    publishedAt: liveResultInput.publishedAt,
    submissionId: liveResultInput.submissionId,
    transparencyNotice: normalizeText(liveResultInput.transparencyNotice)
  };
}

/**
 * Create the persisted history-entry metadata model.
 * @param {{
 *   historyEntryId?: string,
 *   historyVisibility?: 'admin_review' | 'authorized_match_participants',
 *   matchId: string,
 *   primaryMetadataSnapshotId: string,
 *   retrievedAt?: string | null,
 *   submissionId: string
 * }} historyEntryInput
 */
export function createMatchHistoryMetadataEntry(historyEntryInput) {
  return {
    historyEntryId: historyEntryInput.historyEntryId ?? randomUUID(),
    historyVisibility:
      historyEntryInput.historyVisibility ?? 'authorized_match_participants',
    matchId: historyEntryInput.matchId,
    primaryMetadataSnapshotId: historyEntryInput.primaryMetadataSnapshotId,
    retrievedAt: historyEntryInput.retrievedAt ?? null,
    submissionId: historyEntryInput.submissionId
  };
}

/**
 * Clone a stored metadata model safely.
 * @param {Record<string, unknown> | null | undefined} model
 */
export function cloneConnectionMetadataModel(model) {
  return cloneValue(model);
}
