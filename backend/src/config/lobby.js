/* Purpose: Centralize private-lobby defaults, limits, and feature-level timing policies for UC-17. */

export const LOBBY_LIMITS = Object.freeze({
  graceWindowSeconds: 600,
  idempotencyWindowSeconds: 30,
  inviteExpiryHours: 24,
  matchTimerMinutes: {
    default: 15,
    maximum: 30,
    minimum: 5
  },
  maxPlayers: {
    default: 4,
    maximum: 4,
    minimum: 2
  },
  maxRuleVariants: 3,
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

export const LOBBY_ALLOWED_RULE_VARIANTS = Object.freeze([
  'captains_pick',
  'hidden_captain',
  'sudden_death',
  'team_shuffle'
]);

export const DEFAULT_PRIVATE_LOBBY_SETTINGS = Object.freeze({
  matchTimerMinutes: LOBBY_LIMITS.matchTimerMinutes.default,
  maxPlayers: LOBBY_LIMITS.maxPlayers.default,
  ruleVariants: [],
  turnTimerSeconds: LOBBY_LIMITS.turnTimerSeconds.default
});
