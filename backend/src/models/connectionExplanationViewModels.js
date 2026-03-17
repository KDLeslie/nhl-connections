/* Purpose: Build UC-39 supporting-record, warning, and history explanation view models. */
import { randomUUID } from 'node:crypto';
import { normalizeMissingExplanationFields } from './connectionExplanationModels.js';

function normalizeText(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create one supporting-record view for primary or additional explanation review.
 * @param {{
 *   explanationSnapshotId: string,
 *   explanationText?: string | null,
 *   gameType?: 'playoff' | 'regular_season' | null,
 *   isPrimary: boolean,
 *   recordOrder: number,
 *   seasonLabel?: string | null,
 *   supportingRecordViewId?: string,
 *   teamDisplayName?: string | null,
 *   teamId?: string | null
 * }} supportingRecordInput
 */
export function createSupportingRecordView(supportingRecordInput) {
  return {
    explanationSnapshotId: supportingRecordInput.explanationSnapshotId,
    explanationText: normalizeText(supportingRecordInput.explanationText),
    gameType: supportingRecordInput.gameType ?? null,
    isPrimary: supportingRecordInput.isPrimary,
    recordOrder: supportingRecordInput.recordOrder,
    seasonLabel: normalizeText(supportingRecordInput.seasonLabel),
    supportingRecordViewId: supportingRecordInput.supportingRecordViewId ?? randomUUID(),
    teamDisplayName: normalizeText(supportingRecordInput.teamDisplayName),
    teamId: normalizeText(supportingRecordInput.teamId)
  };
}

/**
 * Create one explanation warning record.
 * @param {{
 *   explanationSnapshotId: string,
 *   issueStatus?: 'acknowledged' | 'open' | 'resolved',
 *   missingFields?: string[],
 *   recordedAt: string,
 *   warningRecordId?: string,
 *   warningText: string,
 *   warningType: 'explanation_incomplete' | 'explanation_unavailable'
 * }} warningInput
 */
export function createExplanationWarningRecord(warningInput) {
  return {
    explanationSnapshotId: warningInput.explanationSnapshotId,
    issueStatus: warningInput.issueStatus ?? 'open',
    missingFields: normalizeMissingExplanationFields(warningInput.missingFields),
    recordedAt: warningInput.recordedAt,
    warningRecordId: warningInput.warningRecordId ?? randomUUID(),
    warningText: warningInput.warningText,
    warningType: warningInput.warningType
  };
}

/**
 * Create the persisted history-entry explanation model.
 * @param {{
 *   historyEntryId?: string,
 *   historyVisibility?: 'admin_review' | 'authorized_match_participants',
 *   matchId: string,
 *   primaryExplanationSnapshotId: string,
 *   retrievedAt?: string | null,
 *   submissionId: string
 * }} historyEntryInput
 */
export function createMatchHistoryExplanationEntry(historyEntryInput) {
  return {
    historyEntryId: historyEntryInput.historyEntryId ?? randomUUID(),
    historyVisibility:
      historyEntryInput.historyVisibility ?? 'authorized_match_participants',
    matchId: historyEntryInput.matchId,
    primaryExplanationSnapshotId: historyEntryInput.primaryExplanationSnapshotId,
    retrievedAt: historyEntryInput.retrievedAt ?? null,
    submissionId: historyEntryInput.submissionId
  };
}
