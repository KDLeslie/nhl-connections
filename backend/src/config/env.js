/* Purpose: Read environment-backed configuration for the UC-38 daily dataset refresh flow. */

const DEFAULTS = Object.freeze({
  apiRequestTimeoutMs: 10000,
  bootstrapLookbackDays: 7,
  webApiBaseUrl: 'https://api-web.nhle.com',
  internalCallerSecret: 'change_me',
  maxFetchRetries: 3,
  maxDatasetStalenessHours: 24,
  publicationTargetMinutes: 30,
  retryDelayMilliseconds: 0
});

const SCHEDULER_DEFAULTS = Object.freeze({
  alertEmailTo: 'jgilland@ualberta.ca',
  maxTriggerRetries: 3,
  pollIntervalMs: 60000,
  requireProductionMode: true,
  retryBaseDelayMs: 1000,
  startupCatchupEnabled: true,
  triggerHourUtc: 9
});

const JOIN_DEFAULTS = Object.freeze({
  dependencyUnavailableTimeoutMilliseconds: 3000,
  randomMatchTimeoutSeconds: 60,
  realtimeEndpoint: '/realtime/matches',
  stateSnapshotMaxStalenessMilliseconds: 2000
});

const TURN_SUBMISSION_DEFAULTS = Object.freeze({
  realtimeEndpoint: '/realtime/matches/submission-feedback',
  validationUnavailableAlertSeconds: 30
});

const DEMO_PLAYER_SELECTION_DEFAULTS = Object.freeze({
  multiplayerStartPlayerId: '8478402',
  practiceEndPlayerId: '8471214',
  practiceStartPlayerId: '8478402'
});

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseNonNegativeInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

function parseBoolean(value, fallback) {
  if (typeof value !== 'string') {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') {
    return true;
  }
  if (normalized === 'false') {
    return false;
  }

  return fallback;
}

function parseOptionalBoolean(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') {
    return true;
  }
  if (normalized === 'false') {
    return false;
  }

  return null;
}

function parseCommaDelimitedList(value) {
  if (typeof value !== 'string') {
    return [];
  }

  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function parseOptionalString(value, fallback) {
  if (typeof value !== 'string') {
    return fallback;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : fallback;
}

/**
 * Return the dataset-refresh environment configuration.
 */
export function getDatasetRefreshEnv() {
  return Object.freeze({
    apiRequestTimeoutMs: parsePositiveInteger(
      process.env.DATASET_REFRESH_API_REQUEST_TIMEOUT_MS,
      DEFAULTS.apiRequestTimeoutMs
    ),
    bootstrapLookbackDays: parsePositiveInteger(
      process.env.DATASET_REFRESH_BOOTSTRAP_LOOKBACK_DAYS,
      DEFAULTS.bootstrapLookbackDays
    ),
    webApiBaseUrl: process.env.DATASET_REFRESH_WEB_API_BASE_URL ?? DEFAULTS.webApiBaseUrl,
    alertChannel: process.env.DATASET_REFRESH_ALERT_CHANNEL ?? 'operations',
    internalCallerSecret:
      process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET ?? DEFAULTS.internalCallerSecret,
    maxDatasetStalenessHours: parsePositiveInteger(
      process.env.DATASET_REFRESH_MAX_STALENESS_HOURS,
      DEFAULTS.maxDatasetStalenessHours
    ),
    maxFetchRetries: parsePositiveInteger(
      process.env.DATASET_REFRESH_MAX_FETCH_RETRIES,
      DEFAULTS.maxFetchRetries
    ),
    persistRelationshipSnapshotsInSqlite: parseOptionalBoolean(
      process.env.DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE
    ),
    publicationTargetMinutes: parsePositiveInteger(
      process.env.DATASET_REFRESH_PUBLICATION_TARGET_MINUTES,
      DEFAULTS.publicationTargetMinutes
    ),
    retryDelayMilliseconds: parseNonNegativeInteger(
      process.env.DATASET_REFRESH_RETRY_DELAY_MS,
      DEFAULTS.retryDelayMilliseconds
    ),
    sourceApiToken: process.env.DATASET_REFRESH_SOURCE_API_TOKEN ?? 'change_me'
  });
}

/**
 * Return environment configuration for the external UC-38 scheduler process.
 */
export function getDatasetRefreshSchedulerEnv() {
  const port = parsePositiveInteger(process.env.PORT, 3100);
  return Object.freeze({
    alertEmailTo:
      process.env.DATASET_REFRESH_SCHEDULER_ALERT_EMAIL_TO ??
      SCHEDULER_DEFAULTS.alertEmailTo,
    baseUrl:
      process.env.DATASET_REFRESH_SCHEDULER_BASE_URL ??
      `http://127.0.0.1:${port}`,
    enabled: parseBoolean(
      process.env.DATASET_REFRESH_SCHEDULER_ENABLED,
      false
    ),
    maxTriggerRetries: parsePositiveInteger(
      process.env.DATASET_REFRESH_SCHEDULER_MAX_TRIGGER_RETRIES,
      SCHEDULER_DEFAULTS.maxTriggerRetries
    ),
    pollIntervalMs: parsePositiveInteger(
      process.env.DATASET_REFRESH_SCHEDULER_POLL_INTERVAL_MS,
      SCHEDULER_DEFAULTS.pollIntervalMs
    ),
    requireProductionMode: parseBoolean(
      process.env.DATASET_REFRESH_SCHEDULER_REQUIRE_PRODUCTION_MODE,
      SCHEDULER_DEFAULTS.requireProductionMode
    ),
    retryBaseDelayMs: parsePositiveInteger(
      process.env.DATASET_REFRESH_SCHEDULER_RETRY_BASE_DELAY_MS,
      SCHEDULER_DEFAULTS.retryBaseDelayMs
    ),
    smtp: Object.freeze({
      from: process.env.DATASET_REFRESH_SMTP_FROM ?? '',
      host: process.env.DATASET_REFRESH_SMTP_HOST ?? '',
      password: process.env.DATASET_REFRESH_SMTP_PASSWORD ?? '',
      port: parsePositiveInteger(
        process.env.DATASET_REFRESH_SMTP_PORT,
        587
      ),
      secure: parseBoolean(process.env.DATASET_REFRESH_SMTP_SECURE, false),
      user: process.env.DATASET_REFRESH_SMTP_USER ?? ''
    }),
    startupCatchupEnabled: parseBoolean(
      process.env.DATASET_REFRESH_SCHEDULER_STARTUP_CATCHUP_ENABLED,
      SCHEDULER_DEFAULTS.startupCatchupEnabled
    ),
    triggerHourUtc: parseNonNegativeInteger(
      process.env.DATASET_REFRESH_SCHEDULER_TRIGGER_HOUR_UTC,
      SCHEDULER_DEFAULTS.triggerHourUtc
    )
  });
}

/**
 * Return join-match environment configuration for realtime endpoint and timeout behavior.
 */
export function getJoinMatchEnv() {
  return Object.freeze({
    dependencyUnavailableTimeoutMilliseconds: parsePositiveInteger(
      process.env.JOIN_MATCH_DEPENDENCY_TIMEOUT_MS,
      JOIN_DEFAULTS.dependencyUnavailableTimeoutMilliseconds
    ),
    randomMatchTimeoutSeconds: parsePositiveInteger(
      process.env.JOIN_MATCH_TIMEOUT_SECONDS,
      JOIN_DEFAULTS.randomMatchTimeoutSeconds
    ),
    realtimeEndpoint:
      process.env.JOIN_MATCH_REALTIME_ENDPOINT ?? JOIN_DEFAULTS.realtimeEndpoint,
    stateSnapshotMaxStalenessMilliseconds: parsePositiveInteger(
      process.env.JOIN_MATCH_STATE_STALE_LIMIT_MS,
      JOIN_DEFAULTS.stateSnapshotMaxStalenessMilliseconds
    )
  });
}

/**
 * Return turn-submission environment configuration for realtime and outage alerting behavior.
 */
export function getTurnSubmissionEnv() {
  return Object.freeze({
    realtimeEndpoint:
      process.env.TURN_SUBMISSION_REALTIME_ENDPOINT ??
      TURN_SUBMISSION_DEFAULTS.realtimeEndpoint,
    validationUnavailableAlertSeconds: parsePositiveInteger(
      process.env.TURN_SUBMISSION_UNAVAILABLE_ALERT_SECONDS,
      TURN_SUBMISSION_DEFAULTS.validationUnavailableAlertSeconds
    )
  });
}

/**
 * Return environment configuration for demo-only fixed-player behavior.
 */
export function getDemoPlayerSelectionEnv() {
  return Object.freeze({
    eligibleAccountIds: parseCommaDelimitedList(process.env.DEMO_FIXED_PLAYERS_ACCOUNT_IDS),
    eligibleUsernames: parseCommaDelimitedList(process.env.DEMO_FIXED_PLAYERS_USERNAMES),
    enabled: parseBoolean(process.env.DEMO_FIXED_PLAYERS_ENABLED, false),
    multiplayerStartPlayerId: parseOptionalString(
      process.env.DEMO_MULTIPLAYER_START_PLAYER_ID,
      DEMO_PLAYER_SELECTION_DEFAULTS.multiplayerStartPlayerId
    ),
    practiceEndPlayerId: parseOptionalString(
      process.env.DEMO_PRACTICE_END_PLAYER_ID,
      DEMO_PLAYER_SELECTION_DEFAULTS.practiceEndPlayerId
    ),
    practiceStartPlayerId: parseOptionalString(
      process.env.DEMO_PRACTICE_START_PLAYER_ID,
      DEMO_PLAYER_SELECTION_DEFAULTS.practiceStartPlayerId
    )
  });
}
