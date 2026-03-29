/* Purpose: Expose private-lobby participant powerup loadout read/save handlers. */

/**
 * Create private-lobby powerup loadout handlers.
 * @param {{
 *   privateLobbyPowerupLoadoutService: ReturnType<import('../../services/privateLobbyPowerupLoadoutService.js').createPrivateLobbyPowerupLoadoutService>
 * }} options
 */
export function createPrivateLobbyPowerupLoadoutHandler({
  privateLobbyPowerupLoadoutService
}) {
  return {
    get(request, response, next) {
      try {
        const payload = privateLobbyPowerupLoadoutService.getLoadout({
          lobbyId: request.params.lobbyId,
          player: request.privateLobbyPlayer
        });
        response.status(200).json(payload);
      } catch (error) {
        next(error);
      }
    },
    put(request, response, next) {
      try {
        const payload = privateLobbyPowerupLoadoutService.saveLoadout({
          lobbyId: request.params.lobbyId,
          player: request.privateLobbyPlayer,
          selectedPowerupIds: request.body?.selectedPowerupIds
        });
        response.status(200).json(payload);
      } catch (error) {
        next(error);
      }
    }
  };
}
