/* Purpose: Provide UC-45 canonical player identity resolution with availability signaling. */

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create the canonical player resolver adapter.
 * @param {{
 *   playerIdentityResolutionService: ReturnType<import('../services/validation/playerIdentityResolutionService.js').createPlayerIdentityResolutionService>,
 *   testControls?: {
 *     canonicalIdentityUnavailableRemaining?: number
 *   }
 * }} options
 */
export function createCanonicalPlayerResolver({
  playerIdentityResolutionService,
  testControls = {}
}) {
  function consumeUnavailable() {
    if (Number(testControls.canonicalIdentityUnavailableRemaining ?? 0) <= 0) {
      return false;
    }
    testControls.canonicalIdentityUnavailableRemaining -= 1;
    return true;
  }

  function isCurrentlyAvailable() {
    return Number(testControls.canonicalIdentityUnavailableRemaining ?? 0) <= 0;
  }

  return {
    consumeUnavailability() {
      return consumeUnavailable();
    },
    getDisplayName(canonicalPlayerId) {
      return playerIdentityResolutionService.getCanonicalPlayerDisplayName?.(canonicalPlayerId) ?? null;
    },
    isAvailable() {
      return isCurrentlyAvailable();
    },
    resolve({
      currentPlayerId,
      occurredAt,
      submittedCanonicalPlayerId,
      submittedPlayerText
    }) {
      if (consumeUnavailable()) {
        return {
          resolutionStatus: 'unavailable'
        };
      }

      const canonicalOverride = normalizeOptionalString(submittedCanonicalPlayerId);
      if (canonicalOverride) {
        return playerIdentityResolutionService.resolveSelectedCanonicalPlayer({
          currentPlayerId,
          occurredAt,
          submittedCanonicalPlayerId: canonicalOverride,
          submittedPlayerText
        });
      }

      return playerIdentityResolutionService.resolvePlayerIdentity({
        currentPlayerId,
        occurredAt,
        submittedPlayerText
      });
    }
  };
}
