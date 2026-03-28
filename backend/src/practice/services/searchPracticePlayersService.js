/* Purpose: Provide multiplayer-style fuzzy player suggestions for the current single-player practice state. */
import { PRACTICE_ATTEMPT_STATUS } from '../types.js';

/**
 * Create the practice player-search service.
 * @param {{
 *   playerSearchService: ReturnType<import('../../services/validation/playerSearchService.js').createPlayerSearchService>,
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>
 * }} options
 */
export function createSearchPracticePlayersService({
  playerSearchService,
  practiceRepository
}) {
  return {
    /**
     * Search candidate player suggestions for the current practice attempt state.
     * @param {{
     *   limit?: number,
     *   practiceAttemptId: string,
     *   query: string,
     *   sessionKey: string
     * }} options
     */
    search({
      limit = 8,
      practiceAttemptId,
      query,
      sessionKey
    }) {
      const attempt = practiceRepository.getAccessibleAttempt({
        practiceAttemptId,
        sessionKey
      });

      if (attempt.status !== PRACTICE_ATTEMPT_STATUS.ACTIVE) {
        return {
          candidates: []
        };
      }

      return playerSearchService.searchPlayers({
        currentPlayerId: attempt.currentPlayerId,
        limit,
        query,
        usedPlayerIds: attempt.chainPlayerIds
      });
    }
  };
}
