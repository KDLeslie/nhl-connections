/* Purpose: Retrieve participant rating state for UC-26 match rating processing. */
import { randomUUID } from 'node:crypto';
import {
  createParticipantRatingState,
  PARTICIPANT_RATING_STATE_AVAILABILITY
} from '../../models/matchRating/participantRatingStateModel.js';

function normalizeAccountSet(value) {
  if (!value) {
    return new Set();
  }

  if (value instanceof Set) {
    return new Set([...value].map((entry) => String(entry)));
  }

  if (Array.isArray(value)) {
    return new Set(value.map((entry) => String(entry)));
  }

  if (typeof value === 'object') {
    return new Set(Object.keys(value).filter((key) => value[key]));
  }

  return new Set();
}

/**
 * Create participant rating state service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRatingRepository: ReturnType<import('../../repositories/matchRating/matchRatingRepository.js').createMatchRatingRepository>,
 *   playerCompetitiveProfileModel: ReturnType<import('../../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   testControls?: {
 *     provisionalAccountIds?: Record<string, boolean> | Set<string> | string[],
 *     invalidRatingAccountIds?: Record<string, boolean> | Set<string> | string[]
 *   }
 * }} options
 */
export function createParticipantRatingStateService({
  clock,
  matchRatingRepository,
  playerCompetitiveProfileModel,
  testControls = {}
}) {
  const provisionalAccountIds = normalizeAccountSet(testControls.provisionalAccountIds);
  const invalidAccountIds = normalizeAccountSet(testControls.invalidRatingAccountIds);

  function resolveAvailability(accountId) {
    if (invalidAccountIds.has(accountId)) {
      return {
        availability: PARTICIPANT_RATING_STATE_AVAILABILITY[2],
        currentEloRating: null
      };
    }

    const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
    if (!profile || typeof profile.eloRating !== 'number') {
      return {
        availability: PARTICIPANT_RATING_STATE_AVAILABILITY[1],
        currentEloRating: null
      };
    }

    return {
      availability: PARTICIPANT_RATING_STATE_AVAILABILITY[0],
      currentEloRating: Number(profile.eloRating)
    };
  }

  function resolvePolicyType(accountId) {
    return provisionalAccountIds.has(accountId) ? 'provisional' : 'standard';
  }

  return {
    evaluateParticipantStates({ processingRequestId, participantAccountIds }) {
      const evaluatedAt = clock.now().toISOString();
      const states = participantAccountIds.map((accountId) => {
        const availability = resolveAvailability(accountId);
        const state = createParticipantRatingState({
          participantRatingStateId: randomUUID(),
          processingRequestId,
          participantAccountId: accountId,
          participantRole: 'registered_user',
          ratingPolicyType: resolvePolicyType(accountId),
          currentEloRating: availability.currentEloRating,
          stateAvailability: availability.availability,
          evaluatedAt
        });
        matchRatingRepository.saveParticipantRatingState(state);
        return state;
      });

      const hasMissing = states.some((state) => state.stateAvailability !== 'available');
      return {
        hasMissing,
        states
      };
    }
  };
}
