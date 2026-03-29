/* Purpose: Centralize private-lobby defaults, limits, and feature-level timing policies for UC-17. */

export const LOBBY_LIMITS = Object.freeze({
  graceWindowSeconds: 600,
  idempotencyWindowSeconds: 30,
  inviteExpiryHours: 24,
  maxPlayers: {
    default: 4,
    maximum: 4,
    minimum: 2
  },
  powerupSlotsPerPlayer: {
    default: 2,
    maximum: 20,
    minimum: 0
  },
  rateLimit: {
    requestsPerWindow: 5,
    windowMilliseconds: 60_000
  },
  retryAfterSeconds: 60,
  turnTimerSeconds: {
    default: 45,
    maximum: 120,
    minimum: 15
  }
});

export const PRIVATE_LOBBY_POWERUP_OPTIONS = Object.freeze([
  Object.freeze({
    description: 'Skip your turn and immediately pass play to the next player.',
    displayName: 'Skip',
    powerupId: 'skip'
  }),
  Object.freeze({
    description: 'Show the NHL teams played by the current player in a toggleable popup.',
    displayName: 'List Teams',
    powerupId: 'list_teams'
  }),
  Object.freeze({
    description: 'Block selected players or teams from being used on this turn.',
    displayName: 'Block',
    powerupId: 'block'
  }),
  Object.freeze({
    description: 'Reduce the current player timer to 10 seconds.',
    displayName: 'Speed Up',
    powerupId: 'speed_up'
  }),
  Object.freeze({
    description: 'Reset the current player timer to the full turn duration.',
    displayName: 'Add Time',
    powerupId: 'add_time'
  })
]);

export const DEFAULT_PRIVATE_LOBBY_SETTINGS = Object.freeze({
  maxPlayers: LOBBY_LIMITS.maxPlayers.default,
  powerupSlotsPerPlayer: LOBBY_LIMITS.powerupSlotsPerPlayer.default,
  turnTimerSeconds: LOBBY_LIMITS.turnTimerSeconds.default
});
