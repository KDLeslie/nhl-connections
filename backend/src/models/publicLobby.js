/* Purpose: Normalize UC-18 public-lobby preferences and construct stable matchmaking records. */
import { createHash } from 'node:crypto';
import {
  PUBLIC_LOBBY_ALLOWED_RULE_VARIANTS,
  PUBLIC_LOBBY_ALLOWED_TIMER_RULES,
  PUBLIC_LOBBY_CONFIG,
  PUBLIC_LOBBY_OPTIONS,
  PUBLIC_LOBBY_POWERUP_SLOTS_PER_PLAYER
} from '../config/publicLobbyConfig.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from './publicLobbyErrors.js';

export const PUBLIC_LOBBY_STATUS = Object.freeze({
  CLOSED: 'closed',
  FILLING: 'filling',
  IN_PROGRESS: 'in_progress',
  OPEN: 'open'
});

export const MATCHMAKING_REQUEST_STATUS = Object.freeze({
  ASSIGNED: 'assigned',
  FAILED: 'failed',
  NO_LOBBY: 'no_lobby',
  PENDING: 'pending'
});

export const LOBBY_ASSIGNMENT_STATUS = Object.freeze({
  ASSIGNED: 'assigned',
  CONNECTED: 'connected',
  CONNECTING: 'connecting',
  DENIED: 'denied',
  FAILED: 'failed'
});

export const JOIN_ATTEMPT_OUTCOMES = Object.freeze({
  ASSIGNED: 'assigned',
  LATE_JOIN_DENIED: 'late_join_denied',
  NO_LOBBY: 'no_lobby',
  RETRYING: 'retrying'
});

function listActiveParticipants(participants = []) {
  return participants.filter((participant) => !participant.removedAt);
}

function normalizeRuleVariants(ruleVariants = []) {
  if (!Array.isArray(ruleVariants)) {
    throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, {
      fieldErrors: [
        {
          field: 'preferences.settings.ruleVariants',
          message: 'ruleVariants must be provided as an array when specified.',
          reason: 'invalid_type'
        }
      ]
    });
  }

  const normalizedVariants = [...new Set(
    ruleVariants
      .map((value) => String(value).trim())
      .filter((value) => value.length > 0)
  )].sort();

  const unsupportedVariants = normalizedVariants.filter(
    (value) => !PUBLIC_LOBBY_ALLOWED_RULE_VARIANTS.includes(value)
  );

  if (unsupportedVariants.length > 0) {
    throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, {
      fieldErrors: [
        {
          field: 'preferences.settings.ruleVariants',
          message: `Unsupported ruleVariants: ${unsupportedVariants.join(', ')}.`,
          reason: 'unsupported_value'
        }
      ]
    });
  }

  return normalizedVariants;
}

/**
 * Normalize the public-lobby settings subset shared by public lobby records and requests.
 * @param {Record<string, unknown> | undefined} settings
 */
export function normalizePublicLobbySettings(settings = {}) {
  const maxPlayers = Number(
    settings.maxPlayers ?? PUBLIC_LOBBY_CONFIG.defaultPreferences.settings.maxPlayers
  );

  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 10) {
    throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, {
      fieldErrors: [
        {
          field: 'preferences.settings.maxPlayers',
          message: 'maxPlayers must be an integer between 2 and 10.',
          reason: 'out_of_bounds'
        }
      ]
    });
  }

  const timerRules = String(
    settings.timerRules ?? PUBLIC_LOBBY_CONFIG.defaultPreferences.settings.timerRules
  ).trim();

  if (!PUBLIC_LOBBY_ALLOWED_TIMER_RULES.includes(timerRules)) {
    throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, {
      fieldErrors: [
        {
          field: 'preferences.settings.timerRules',
          message: `timerRules must be one of: ${PUBLIC_LOBBY_ALLOWED_TIMER_RULES.join(', ')}.`,
          reason: 'unsupported_value'
        }
      ]
    });
  }

  return {
    maxPlayers,
    powerupSlotsPerPlayer: PUBLIC_LOBBY_POWERUP_SLOTS_PER_PLAYER,
    ruleVariants: normalizeRuleVariants(settings.ruleVariants ?? []),
    timerRules
  };
}

/**
 * Normalize the matchmaking preferences accepted by the join-public-lobby endpoint.
 * @param {Record<string, unknown> | undefined} preferences
 */
export function normalizeMatchmakingPreferences(preferences = {}) {
  const region = String(
    preferences.region ?? PUBLIC_LOBBY_CONFIG.defaultPreferences.region
  ).trim();

  if (!region) {
    throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, {
      fieldErrors: [
        {
          field: 'preferences.region',
          message: 'region is required.',
          reason: 'required'
        }
      ]
    });
  }

  return {
    region,
    settings: normalizePublicLobbySettings(preferences.settings)
  };
}

/**
 * Build a deterministic fingerprint for the supplied public-lobby preferences.
 * @param {ReturnType<typeof normalizeMatchmakingPreferences> | Record<string, unknown>} preferences
 */
export function buildPublicLobbyPreferencesFingerprint(preferences) {
  return createHash('sha256')
    .update(JSON.stringify(normalizeMatchmakingPreferences(preferences)))
    .digest('hex');
}

/**
 * Create the runtime participant snapshot used by public-lobby assignment and sync flows.
 * @param {{
 *   displayName: string,
 *   joinedAt: string,
 *   participantId: string,
 *   playerId?: string | null,
 *   ready?: boolean,
 *   removedAt?: string | null,
 *   role?: string
 * }} options
 */
export function createPublicLobbyParticipant({
  displayName,
  joinedAt,
  participantId,
  playerId = null,
  ready = false,
  removedAt = null,
  role = 'player'
}) {
  return {
    displayName,
    joinedAt,
    participantId,
    playerId,
    ready,
    removedAt,
    role
  };
}

function createDefaultReadyStatus(participants) {
  return participants.reduce((readyStatus, participant) => ({
    ...readyStatus,
    [participant.participantId]: Boolean(participant.ready)
  }), {});
}

/**
 * Create a public-lobby runtime record that can be stored by the shared lobby repository.
 * @param {{
 *   createdAt: string,
 *   currentPlayers?: number,
 *   lobbyId: string,
 *   participants?: Array<ReturnType<typeof createPublicLobbyParticipant>>,
 *   readyStatus?: Record<string, boolean>,
 *   region?: string,
 *   settings?: Record<string, unknown>,
 *   stateVersion?: number,
 *   status?: 'open' | 'filling' | 'in_progress' | 'closed',
 *   updatedAt?: string
 * }} options
 */
export function createPublicLobbyRecord({
  autoStartCountdownDurationSeconds = PUBLIC_LOBBY_CONFIG.autoStart.countdownSeconds,
  autoStartCountdownExpiresAt = null,
  autoStartCountdownStartedAt = null,
  createdAt,
  currentPlayers,
  lobbyId,
  participants = [],
  readyStatus,
  region = PUBLIC_LOBBY_CONFIG.defaultPreferences.region,
  settings = PUBLIC_LOBBY_CONFIG.defaultPreferences.settings,
  stateVersion = 1,
  status = PUBLIC_LOBBY_STATUS.OPEN,
  updatedAt = createdAt
}) {
  const normalizedSettings = normalizePublicLobbySettings(settings);
  const activeParticipants = listActiveParticipants(participants).map((participant) =>
    structuredClone(participant)
  );

  return {
    createdAt,
    currentPlayers: currentPlayers ?? activeParticipants.length,
    lobbyId,
    maxPlayers: normalizedSettings.maxPlayers,
    participants: activeParticipants,
    readyStatus: readyStatus ? structuredClone(readyStatus) : createDefaultReadyStatus(activeParticipants),
    autoStartCountdownDurationSeconds,
    autoStartCountdownExpiresAt,
    autoStartCountdownStartedAt,
    region,
    settings: normalizedSettings,
    stateVersion,
    status,
    updatedAt,
    visibility: 'public'
  };
}

/**
 * Create the stored matchmaking request record for a player join attempt.
 * @param {{
 *   attemptCount?: number,
 *   createdAt: string,
 *   playerId: string,
 *   region: string,
 *   requestId: string,
 *   role: string,
 *   settings: ReturnType<typeof normalizePublicLobbySettings>,
 *   status?: 'pending' | 'assigned' | 'no_lobby' | 'failed',
 *   updatedAt?: string
 * }} options
 */
export function createMatchmakingRequest({
  attemptCount = 1,
  createdAt,
  playerId,
  region,
  requestId,
  role,
  settings,
  status = MATCHMAKING_REQUEST_STATUS.PENDING,
  updatedAt = createdAt
}) {
  return {
    attemptCount,
    createdAt,
    playerId,
    region,
    requestId,
    role,
    settings: structuredClone(settings),
    status,
    updatedAt
  };
}

/**
 * Create a point-in-time lobby snapshot returned to the joining player.
 * @param {ReturnType<typeof createPublicLobbyRecord>} lobby
 * @param {{ capturedAt?: string }} options
 */
export function createLobbyStateSnapshot(lobby, { capturedAt = new Date().toISOString() } = {}) {
  const activeParticipants = listActiveParticipants(lobby.participants);
  const countdownExpiresAtMilliseconds =
    typeof lobby.autoStartCountdownExpiresAt === 'string'
      ? new Date(lobby.autoStartCountdownExpiresAt).getTime()
      : NaN;
  const capturedAtMilliseconds = new Date(capturedAt).getTime();
  const countdownSecondsRemaining =
    Number.isFinite(countdownExpiresAtMilliseconds) &&
    Number.isFinite(capturedAtMilliseconds) &&
    countdownExpiresAtMilliseconds > capturedAtMilliseconds
      ? Math.ceil((countdownExpiresAtMilliseconds - capturedAtMilliseconds) / 1000)
      : null;

  return {
    autoStartCountdownSecondsRemaining: countdownSecondsRemaining,
    capturedAt,
    lobbyId: lobby.lobbyId,
    lobbyStatus: lobby.status,
    participants: activeParticipants.map((participant) => ({
      displayName: participant.displayName,
      participantId: participant.participantId,
      ready: Boolean(lobby.readyStatus?.[participant.participantId] ?? participant.ready)
    })),
    readyStatus: structuredClone(lobby.readyStatus ?? {}),
    settings: structuredClone(lobby.settings),
    stateVersion: lobby.stateVersion
  };
}

/**
 * Create the stored assignment record for a successful public-lobby join.
 * @param {{
 *   assignmentId: string,
 *   assignedAt: string,
 *   connectToken: string,
 *   expiresAt: string,
 *   lobbyId: string,
 *   participantId: string,
 *   playerId: string,
 *   requestId: string,
 *   status?: 'assigned' | 'connecting' | 'connected' | 'failed' | 'denied'
 * }} options
 */
export function createLobbyAssignment({
  assignmentId,
  assignedAt,
  connectToken,
  expiresAt,
  lobbyId,
  participantId,
  playerId,
  requestId,
  status = LOBBY_ASSIGNMENT_STATUS.ASSIGNED
}) {
  return {
    assignmentId,
    assignedAt,
    connectToken,
    expiresAt,
    lobbyId,
    participantId,
    playerId,
    requestId,
    status
  };
}

/**
 * Create the stored join-attempt record used for deduplication.
 * @param {{
 *   attemptKey: string,
 *   createdAt: string,
 *   lastAssignmentId?: string | null,
 *   lastOutcome: 'assigned' | 'no_lobby' | 'retrying' | 'late_join_denied',
 *   playerId: string,
 *   response: Record<string, unknown>
 * }} options
 */
export function createJoinAttemptRecord({
  attemptKey,
  createdAt,
  lastAssignmentId = null,
  lastOutcome,
  playerId,
  response
}) {
  return {
    attemptKey,
    createdAt,
    lastAssignmentId,
    lastOutcome,
    playerId,
    response: structuredClone(response),
    windowSeconds: PUBLIC_LOBBY_CONFIG.idempotencyWindowSeconds
  };
}

export { PUBLIC_LOBBY_OPTIONS };
