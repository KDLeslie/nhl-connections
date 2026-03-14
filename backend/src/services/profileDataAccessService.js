/* Purpose: Load registered-player profile summary and history data from durable profile storage. */
import {
  PROFILE_SUMMARY_RECENT_GAME_LIMIT,
  summarizeWinsAndLosses
} from '../models/profileSummaryModel.js';

/**
 * Create the profile data access service.
 * @param {{
 *   clock: { now: () => Date },
 *   playerCompetitiveProfileModel: ReturnType<import('../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   playerMatchHistoryModel: ReturnType<import('../models/player-match-history.js').createPlayerMatchHistoryModel>,
 *   testControls?: { profileSummaryModeByAccountId?: Record<string, string> }
 * }} options
 */
export function createProfileDataAccessService({
  clock,
  playerCompetitiveProfileModel,
  playerMatchHistoryModel,
  testControls
}) {
  function getProfileMode(accountId) {
    return testControls?.profileSummaryModeByAccountId?.[accountId] ?? 'complete';
  }

  return {
    loadFullHistory(accountId) {
      return {
        accountId,
        games: playerMatchHistoryModel.listByAccountId(accountId),
        retrievedAt: clock.now().toISOString()
      };
    },
    loadRegisteredProfile(accountId) {
      const profileMode = getProfileMode(accountId);

      if (profileMode === 'failed') {
        return {
          message: 'Profile data is temporarily unavailable.',
          missingFields: ['eloRating', 'wins', 'losses', 'recentGames'],
          snapshotCapturedAt: clock.now().toISOString(),
          status: 'failed'
        };
      }

      const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
      const allGames = playerMatchHistoryModel.listByAccountId(accountId);
      const record = summarizeWinsAndLosses(allGames);
      const availableData = {};
      const missingFields = [];

      if (profileMode !== 'missing_elo' && typeof profile?.eloRating === 'number') {
        availableData.eloRating = profile.eloRating;
      } else {
        missingFields.push('eloRating');
      }

      if (profileMode !== 'missing_record') {
        availableData.wins = record.wins;
        availableData.losses = record.losses;
      } else {
        missingFields.push('wins', 'losses');
      }

      if (profileMode !== 'missing_recent_games') {
        availableData.recentGames = allGames.slice(0, PROFILE_SUMMARY_RECENT_GAME_LIMIT);
      } else {
        missingFields.push('recentGames');
      }

      return {
        availableData,
        message:
          missingFields.length > 0
            ? 'Some profile details are currently unavailable.'
            : 'Profile data loaded successfully.',
        missingFields,
        snapshotCapturedAt: clock.now().toISOString(),
        status: missingFields.length > 0 ? 'partial' : 'complete'
      };
    }
  };
}
