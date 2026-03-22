/* Purpose: Represent one UC-06 ambiguous-name candidate option for client selection. */

function normalizeString(value, fallback = '') {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

/**
 * Create one disambiguation candidate model.
 * @param {{
 *   birthYear?: number,
 *   candidateId: string,
 *   displayName: string,
 *   position?: string,
 *   seasonLabel?: string,
 *   teamDisplayName?: string
 * }} input
 */
export function createDisambiguationCandidate(input) {
  if (typeof input.candidateId !== 'string' || input.candidateId.trim().length === 0) {
    throw new TypeError('candidateId must be a non-empty string.');
  }

  if (typeof input.displayName !== 'string' || input.displayName.trim().length === 0) {
    throw new TypeError('displayName must be a non-empty string.');
  }

  return {
    birthYear: Number.isInteger(input.birthYear) ? input.birthYear : 0,
    candidateId: input.candidateId.trim(),
    displayName: input.displayName.trim(),
    position: normalizeString(input.position, 'unknown'),
    seasonLabel: normalizeString(input.seasonLabel, 'unknown'),
    teamDisplayName: normalizeString(input.teamDisplayName, 'unknown')
  };
}
