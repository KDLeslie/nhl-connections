/* Purpose: Evaluate full-profile availability before account gameplay access is granted. */
import { createProfileLoadResult } from '../../models/auth/ProfileLoadResult.js';

/**
 * Create the profile completeness service.
 * @param {{
 *   clock: { now: () => Date },
 *   playerCompetitiveProfileModel: ReturnType<import('../../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   testControls?: { profileLoadModeByAccountId?: Record<string, string> }
 * }} options
 */
export function createProfileCompletenessService({
  clock,
  playerCompetitiveProfileModel,
  testControls
}) {
  return {
    loadProfile(account) {
      const profile = playerCompetitiveProfileModel.findByAccountId(account.accountId);
      const profileMode = testControls?.profileLoadModeByAccountId?.[account.accountId] ?? 'complete';

      if (profileMode === 'failed') {
        return createProfileLoadResult({
          accountId: account.accountId,
          missingFields: ['identity', 'progress', 'elo'],
          requiredFieldGroups: {
            elo: false,
            identity: false,
            progress: false
          },
          retrievedAt: clock.now().toISOString(),
          status: 'failed'
        });
      }

      const requiredFieldGroups = {
        elo: Boolean(profile && typeof profile.eloRating === 'number' && profileMode !== 'missing_elo'),
        identity: Boolean(account.emailCanonical && account.username && profileMode !== 'missing_identity'),
        progress: Boolean(profile && typeof profile.matchHistoryEnabled === 'boolean' && profileMode !== 'missing_progress')
      };
      const missingFields = Object.entries(requiredFieldGroups)
        .filter(([, value]) => !value)
        .map(([group]) => group);

      return createProfileLoadResult({
        accountId: account.accountId,
        missingFields,
        requiredFieldGroups,
        retrievedAt: clock.now().toISOString(),
        status: missingFields.length === 0 ? 'complete' : 'partial'
      });
    }
  };
}
