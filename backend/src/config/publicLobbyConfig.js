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

export const PUBLIC_LOBBY_CONFIG = Object.freeze({
  allowGuestContinuationOnAuthFailure: true,
  defaultPreferences: {
    region: 'ca-central',
    settings: {
      maxPlayers: 4,
      ruleVariants: [],
      timerRules: 'standard'
    }
  },
  idempotencyWindowSeconds: 30,
  joinTimeoutMilliseconds: 5_000,
  retryAfterSeconds: 5,
  stateSyncTimeoutMilliseconds: 2_000
});
