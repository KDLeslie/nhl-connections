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
 *   guestSessionModel?: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   profileDataAccessService: ReturnType<import('./profileDataAccessService.js').createProfileDataAccessService>
 * }} options
 */
export function createProfileSummaryService({
  clock,
  guestSessionModel = {
    findById() {
      return null;
    }
  },
  profileDataAccessService
}) {
  function toNonNegativeInteger(value, fallback) {
    return Number.isInteger(value) && value >= 0 ? value : fallback;
  }

  function readGuestCompetitiveProfile(guestSessionId) {
    const session = guestSessionModel.findById(guestSessionId);
    const sessionProfile = session?.playerState?.sessionCompetitiveProfile;

    return {
      eloRating:
        typeof sessionProfile?.eloRating === 'number' && Number.isFinite(sessionProfile.eloRating)
          ? sessionProfile.eloRating
          : undefined,
      losses: toNonNegativeInteger(sessionProfile?.losses, undefined),
      recentGames: Array.isArray(sessionProfile?.recentGames) ? sessionProfile.recentGames : undefined,
      wins: toNonNegativeInteger(sessionProfile?.wins, undefined)
    };
  }

  return {
    getFullHistory(sessionContext) {
      const history = profileDataAccessService.loadFullHistory(sessionContext.accountId);
      return createFullProfileHistoryView(history);
    },
    getSummary(sessionContext) {
      if (sessionContext.playerType === 'guest_user') {
        const guestProfile = readGuestCompetitiveProfile(sessionContext.guestSessionId);
        return {
          status: 'complete',
          summary: createGuestSummarySnapshot({
            eloRating: guestProfile.eloRating,
            losses: guestProfile.losses,
            recentGames: guestProfile.recentGames,
            snapshotCapturedAt: clock.now().toISOString(),
            wins: guestProfile.wins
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
