/* Purpose: Centralize UC-18 public-lobby matchmaking policies, defaults, and retry windows. */

export const PUBLIC_LOBBY_OPTIONS = Object.freeze([
  'continue_search',
  'create_new_lobby',
  'return_main_menu'
]);

export const PUBLIC_LOBBY_ALLOWED_RULE_VARIANTS = Object.freeze([
  'captains_pick',
  'hidden_captain',
  'sudden_death',
  'team_shuffle'
]);

export const PUBLIC_LOBBY_ALLOWED_TIMER_RULES = Object.freeze([
  'standard',
  'rapid',
  'blitz'
]);

export const PUBLIC_LOBBY_POWERUP_SLOTS_PER_PLAYER = 3;

export const PUBLIC_LOBBY_CONFIG = Object.freeze({
  allowGuestContinuationOnAuthFailure: true,
  autoStart: Object.freeze({
    countdownSeconds: 20,
    minimumPlayers: 2
  }),
  defaultPreferences: {
    region: 'ca-central',
    settings: {
      maxPlayers: 10,
      powerupSlotsPerPlayer: PUBLIC_LOBBY_POWERUP_SLOTS_PER_PLAYER,
      ruleVariants: [],
      timerRules: 'standard'
    }
  },
  idempotencyWindowSeconds: 30,
  joinTimeoutMilliseconds: 5_000,
  retryAfterSeconds: 5,
  stateSyncTimeoutMilliseconds: 2_000
});
