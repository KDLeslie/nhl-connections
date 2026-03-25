/* Purpose: Resolve spectator-chain visibility and message rules for live and completed matches. */

export const SPECTATOR_CHAIN_RESTRICTED_MESSAGE = 'Chain view unavailable in this match.';

export const SPECTATOR_CHAIN_VISIBILITY_STATUS = Object.freeze({
  AVAILABLE: 'available',
  RESTRICTED_LIVE: 'restricted_live',
  UNAVAILABLE: 'unavailable'
});

/**
 * Create spectator-chain visibility policy helpers.
 */
export function createSpectatorChainPolicy() {
  return {
    resolveVisibility({ match }) {
      if (!match) {
        return {
          message: 'Chain view is unavailable because this match could not be found.',
          visibilityStatus: SPECTATOR_CHAIN_VISIBILITY_STATUS.UNAVAILABLE
        };
      }

      if (match.spectatorModeEnabled === false) {
        return {
          message: 'Spectator mode is unavailable for this match.',
          visibilityStatus: SPECTATOR_CHAIN_VISIBILITY_STATUS.UNAVAILABLE
        };
      }

      if (
        match.spectatorChainVisibility === SPECTATOR_CHAIN_VISIBILITY_STATUS.RESTRICTED_LIVE &&
        match.status !== 'completed'
      ) {
        return {
          message: SPECTATOR_CHAIN_RESTRICTED_MESSAGE,
          visibilityStatus: SPECTATOR_CHAIN_VISIBILITY_STATUS.RESTRICTED_LIVE
        };
      }

      return {
        message: null,
        visibilityStatus: SPECTATOR_CHAIN_VISIBILITY_STATUS.AVAILABLE
      };
    }
  };
}

