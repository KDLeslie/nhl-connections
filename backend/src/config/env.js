/* Purpose: Read environment-backed configuration for the UC-38 daily dataset refresh flow. */

const DEFAULTS = Object.freeze({
  apiRequestTimeoutMs: 10000,
  bootstrapLookbackDays: 7,
  webApiBaseUrl: 'https://api-web.nhle.com',
  maxFetchRetries: 3,
  maxDatasetStalenessHours: 24,
  publicationTargetMinutes: 30,
  retryDelayMilliseconds: 0
});

const JOIN_DEFAULTS = Object.freeze({
  dependencyUnavailableTimeoutMilliseconds: 3000,
  randomMatchTimeoutSeconds: 60,
  realtimeEndpoint: '/realtime/matches',
  stateSnapshotMaxStalenessMilliseconds: 2000
});

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseNonNegativeInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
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
    maxDatasetStalenessHours: parsePositiveInteger(
      process.env.DATASET_REFRESH_MAX_STALENESS_HOURS,
      DEFAULTS.maxDatasetStalenessHours
    ),
    maxFetchRetries: parsePositiveInteger(
      process.env.DATASET_REFRESH_MAX_FETCH_RETRIES,
      DEFAULTS.maxFetchRetries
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
