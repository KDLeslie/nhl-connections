/* Purpose: Build UC-36 alternate-context and review-flag models for stored accepted metadata. */
import { randomUUID } from 'node:crypto';
import { normalizeMissingMetadataFields } from './connectionMetadataModels.js';

function normalizeText(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create a stored alternate evidence-context model.
 * @param {{
 *   alternateContextId?: string,
 *   contextOrder: number,
 *   gameType: 'playoff' | 'regular_season',
 *   metadataSnapshotId: string,
 *   seasonLabel: string,
 *   teamDisplayName?: string | null,
 *   teamId: string
 * }} contextInput
 */
export function createAlternateEvidenceContext(contextInput) {
  return {
    alternateContextId: contextInput.alternateContextId ?? randomUUID(),
    contextOrder: contextInput.contextOrder,
    gameType: contextInput.gameType,
    isPrimary: false,
    metadataSnapshotId: contextInput.metadataSnapshotId,
    seasonLabel: contextInput.seasonLabel,
    teamDisplayName: normalizeText(contextInput.teamDisplayName),
    teamId: normalizeText(contextInput.teamId)
  };
}

function inferReasonCode(missingFields) {
  if (missingFields.length > 1) {
    return 'multiple_missing_fields';
  }

  if (missingFields[0] === 'team') {
    return 'missing_team';
  }

  if (missingFields[0] === 'season') {
    return 'missing_season';
  }

  return 'missing_game_type';
}

/**
 * Create a stored metadata-review flag model.
 * @param {{
 *   flagStatus?: 'acknowledged' | 'open' | 'resolved',
 *   metadataSnapshotId: string,
 *   missingFields: string[],
 *   playerNoticeRequired?: boolean,
 *   reasonCode?: 'missing_game_type' | 'missing_season' | 'missing_team' | 'multiple_missing_fields',
 *   recordedAt: string,
 *   reviewFlagId?: string
 * }} reviewFlagInput
 */
export function createMetadataReviewFlag(reviewFlagInput) {
  const missingFields = normalizeMissingMetadataFields(reviewFlagInput.missingFields);

  return {
    flagStatus: reviewFlagInput.flagStatus ?? 'open',
    metadataSnapshotId: reviewFlagInput.metadataSnapshotId,
    missingFields,
    playerNoticeRequired: reviewFlagInput.playerNoticeRequired ?? true,
    reasonCode: reviewFlagInput.reasonCode ?? inferReasonCode(missingFields),
    recordedAt: reviewFlagInput.recordedAt,
    reviewFlagId: reviewFlagInput.reviewFlagId ?? randomUUID()
  };
}
