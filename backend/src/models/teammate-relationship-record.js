/* Purpose: Represent authoritative teammate edges and their supporting same-game evidence. */

import { normalizeSupportingGameType } from './normalized-relationship-evidence-record.js';

export const TEAMMATE_RELATIONSHIP_STATUSES = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'removed_from_active_use',
  REMOVED_FROM_ACTIVE_USE: 'removed_from_active_use'
});

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create a stable pair key with sorted player identifiers.
 * @param {string} playerAId
 * @param {string} playerBId
 */
export function createOrderedPlayerPair(playerAId, playerBId) {
  return [String(playerAId).trim(), String(playerBId).trim()].sort();
}

/**
 * Create the stable relationship identifier.
 * @param {{
 *   playerAId: string,
 *   playerBId: string,
 *   supportingTeamId: string,
 *   supportingSeasonLabel: string,
 *   supportingGameId: string,
 *   supportingGameType: string
 * }} input
 */
export function createRelationshipId(input) {
  const [playerAId, playerBId] = createOrderedPlayerPair(input.playerAId, input.playerBId);
  return [
    playerAId,
    playerBId,
    input.supportingTeamId,
    input.supportingSeasonLabel,
    input.supportingGameId,
    normalizeSupportingGameType(input.supportingGameType)
  ].join('::');
}

/**
 * Create one teammate relationship record.
 * @param {{
 *   batchId: string,
 *   playerAId: string,
 *   playerBId: string,
 *   sourceSnapshotId: string,
 *   supportingTeamId: string,
 *   supportingSeasonLabel: string,
 *   supportingGameId: string,
 *   supportingGameType: string,
 *   lastValidatedFromSourceAt: string,
 *   lastQueryReadyAt?: string | null,
 *   relationshipId?: string,
 *   relationshipStatus?: string
 * }} input
 */
export function createTeammateRelationshipRecord(input) {
  const [playerAId, playerBId] = createOrderedPlayerPair(input.playerAId, input.playerBId);
  assertNonEmptyString(playerAId, 'playerAId');
  assertNonEmptyString(playerBId, 'playerBId');
  assertNonEmptyString(input.sourceSnapshotId, 'sourceSnapshotId');
  assertNonEmptyString(input.supportingTeamId, 'supportingTeamId');
  assertNonEmptyString(input.supportingSeasonLabel, 'supportingSeasonLabel');
  assertNonEmptyString(input.supportingGameId, 'supportingGameId');
  assertNonEmptyString(input.lastValidatedFromSourceAt, 'lastValidatedFromSourceAt');

  if (playerAId === playerBId) {
    throw new TypeError('teammate relationships require two distinct player identities.');
  }

  return {
    batchId: input.batchId ?? null,
    lastQueryReadyAt: input.lastQueryReadyAt ?? null,
    lastValidatedFromSourceAt: input.lastValidatedFromSourceAt,
    playerAId,
    playerBId,
    relationshipId: input.relationshipId ?? createRelationshipId(input),
    relationshipStatus: input.relationshipStatus ?? TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE,
    sourceSnapshotId: input.sourceSnapshotId,
    supportingGameId: input.supportingGameId.trim(),
    supportingGameType: normalizeSupportingGameType(input.supportingGameType),
    supportingSeasonLabel: input.supportingSeasonLabel.trim(),
    supportingTeamId: input.supportingTeamId.trim()
  };
}
