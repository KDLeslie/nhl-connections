/* Purpose: Assemble profile summary snapshots and full history views from validated session contexts. */
import {
  createFullProfileHistoryView,
  createGuestSummarySnapshot,
  createPartialProfileSummary,
  createRegisteredSummarySnapshot
} from '../models/profileSummaryModel.js';

/**
 * Create the profile summary service.
 * @param {{
 *   clock: { now: () => Date },
 *   profileDataAccessService: ReturnType<import('./profileDataAccessService.js').createProfileDataAccessService>
 * }} options
 */
export function createProfileSummaryService({ clock, profileDataAccessService }) {
  return {
    getFullHistory(sessionContext) {
      const history = profileDataAccessService.loadFullHistory(sessionContext.accountId);
      return createFullProfileHistoryView(history);
    },
    getSummary(sessionContext) {
      if (sessionContext.playerType === 'guest_user') {
        return {
          status: 'complete',
          summary: createGuestSummarySnapshot({
            snapshotCapturedAt: clock.now().toISOString()
          })
        };
      }

      const profileResult = profileDataAccessService.loadRegisteredProfile(sessionContext.accountId);

      if (profileResult.status === 'failed') {
        return {
          message: profileResult.message,
          status: 'failed'
        };
      }

      if (profileResult.status === 'partial') {
        return {
          status: 'partial',
          summary: createPartialProfileSummary(profileResult)
        };
      }

      return {
        status: 'complete',
        summary: createRegisteredSummarySnapshot({
          eloRating: profileResult.availableData.eloRating,
          losses: profileResult.availableData.losses,
          recentGames: profileResult.availableData.recentGames,
          snapshotCapturedAt: profileResult.snapshotCapturedAt,
          wins: profileResult.availableData.wins
        })
      };
    }
  };
}
