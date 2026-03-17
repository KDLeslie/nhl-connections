/* Purpose: Build authoritative UC-39 connection-explanation snapshot, evidence, and live-result models. */
import { randomUUID } from 'node:crypto';

function cloneValue(value) {
  return value === null || value === undefined ? value ?? null : structuredClone(value);
}

function normalizeText(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Normalize missing-field values into canonical UC-39 ordering.
 * @param {string[]} missingFields
 */
export function normalizeMissingExplanationFields(missingFields = []) {
  const orderedFields = ['team', 'season', 'game_type', 'explanation_text'];
  return orderedFields.filter((fieldName) => missingFields.includes(fieldName));
}

/**
 * Create the persisted accepted-connection explanation snapshot.
 * @param {{
 *   acceptedPlayerId: string,
 *   completenessStatus: 'complete' | 'incomplete',
 *   displayedAt: string,
 *   explanationSnapshotId?: string,
 *   explanationText?: string | null,
 *   gameType?: 'playoff' | 'regular_season' | null,
 *   matchId: string,
 *   missingFields?: string[],
 *   seasonLabel?: string | null,
 *   submissionId: string,
 *   teamDisplayName?: string | null,
 *   teamId?: string | null,
 *   turnId: string
 * }} snapshotInput
 */
export function createAcceptedConnectionExplanationSnapshot(snapshotInput) {
  return {
    acceptedPlayerId: snapshotInput.acceptedPlayerId,
    completenessStatus: snapshotInput.completenessStatus,
    displayedAt: snapshotInput.displayedAt,
    explanationSnapshotId: snapshotInput.explanationSnapshotId ?? randomUUID(),
    explanationText: normalizeText(snapshotInput.explanationText),
    gameType: snapshotInput.gameType ?? null,
    matchId: snapshotInput.matchId,
    missingFields: normalizeMissingExplanationFields(snapshotInput.missingFields),
    seasonLabel: normalizeText(snapshotInput.seasonLabel),
    submissionId: snapshotInput.submissionId,
    teamDisplayName: normalizeText(snapshotInput.teamDisplayName),
    teamId: normalizeText(snapshotInput.teamId),
    turnId: snapshotInput.turnId
  };
}

/**
 * Create a normalized primary supporting-evidence record.
 * @param {{
 *   acceptedPlayerId: string,
 *   gameType?: 'playoff' | 'regular_season' | null,
 *   matchId: string,
 *   seasonLabel?: string | null,
 *   selectedAsPrimary?: boolean,
 *   submissionId: string,
 *   supportingEvidenceRecordId?: string,
 *   teamDisplayName?: string | null,
 *   teamId?: string | null
 * }} evidenceInput
 */
export function createSupportingEvidenceRecord(evidenceInput) {
  return {
    acceptedPlayerId: evidenceInput.acceptedPlayerId,
    gameType: evidenceInput.gameType ?? null,
    matchId: evidenceInput.matchId,
    retrievedAfterAcceptance: true,
    seasonLabel: normalizeText(evidenceInput.seasonLabel),
    selectedAsPrimary: evidenceInput.selectedAsPrimary ?? true,
    submissionId: evidenceInput.submissionId,
    supportingEvidenceRecordId: evidenceInput.supportingEvidenceRecordId ?? randomUUID(),
    teamDisplayName: normalizeText(evidenceInput.teamDisplayName),
    teamId: normalizeText(evidenceInput.teamId)
  };
}

/**
 * Create the persisted live accepted-explanation result model.
 * @param {{
 *   acceptedPlayerId: string,
 *   additionalSupportingRecordCount: number,
 *   historyRecorded?: boolean,
 *   liveResultId?: string,
 *   matchId: string,
 *   nextTurnReady?: boolean,
 *   participantAudience?: 'all_active_participants',
 *   primaryExplanationSnapshotId: string,
 *   publishedAt: string,
 *   submissionId: string,
 *   transparencyWarning?: string | null
 * }} liveResultInput
 */
export function createLiveAcceptedExplanationResult(liveResultInput) {
  return {
    acceptedPlayerId: liveResultInput.acceptedPlayerId,
    additionalSupportingRecordCount: liveResultInput.additionalSupportingRecordCount,
    historyRecorded: liveResultInput.historyRecorded ?? true,
    liveResultId: liveResultInput.liveResultId ?? randomUUID(),
    matchId: liveResultInput.matchId,
    nextTurnReady: liveResultInput.nextTurnReady ?? true,
    participantAudience: liveResultInput.participantAudience ?? 'all_active_participants',
    primaryExplanationSnapshotId: liveResultInput.primaryExplanationSnapshotId,
    publishedAt: liveResultInput.publishedAt,
    submissionId: liveResultInput.submissionId,
    transparencyWarning: normalizeText(liveResultInput.transparencyWarning)
  };
}

/**
 * Clone a stored connection-explanation model safely.
 * @param {Record<string, unknown> | null | undefined} model
 */
export function cloneConnectionExplanationModel(model) {
  return cloneValue(model);
}
