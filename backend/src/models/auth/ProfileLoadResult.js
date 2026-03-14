/* Purpose: Normalize profile-availability checks into an explicit completeness contract. */
import { PROFILE_REQUIRED_GROUPS } from '../../config/authPolicy.js';

/**
 * @typedef {{
 *   accountId: string,
 *   missingFields: string[],
 *   requiredFieldGroups: Record<'elo' | 'identity' | 'progress', boolean>,
 *   retrievedAt: string,
 *   status: 'complete' | 'failed' | 'partial'
 * }} ProfileLoadResult
 */

/**
 * Build a profile-load result with deterministic status and missing-field semantics.
 * @param {{
 *   accountId: string,
 *   missingFields?: string[],
 *   requiredFieldGroups: Record<'elo' | 'identity' | 'progress', boolean>,
 *   retrievedAt: string,
 *   status?: 'complete' | 'failed' | 'partial'
 * }} options
 * @returns {ProfileLoadResult}
 */
export function createProfileLoadResult({
  accountId,
  missingFields = [],
  requiredFieldGroups,
  retrievedAt,
  status
}) {
  const inferredStatus =
    status ??
    (PROFILE_REQUIRED_GROUPS.every((group) => requiredFieldGroups[group]) ? 'complete' : 'partial');

  return {
    accountId,
    missingFields,
    requiredFieldGroups,
    retrievedAt,
    status: inferredStatus
  };
}
