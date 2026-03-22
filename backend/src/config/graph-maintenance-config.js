/* c8 ignore start */
/* Purpose: Centralize environment-backed defaults for UC-37 graph maintenance behavior. */

const DEFAULTS = Object.freeze({
  indexLagThresholdMinutes: 5,
  neo4jFallbackEnabled: true,
  neo4jDatabase: 'neo4j',
  neo4jPassword: 'change_me',
  neo4jUri: 'neo4j://localhost:7687',
  neo4jUsername: 'neo4j',
  recoveryMaxAttempts: 3
});

function parseEnabledFlag(value, fallback = false) {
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

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Read graph-maintenance configuration from the environment.
 */
export function getGraphMaintenanceConfig() {
  const neo4jDatabase = process.env.GRAPH_NEO4J_DATABASE ?? DEFAULTS.neo4jDatabase;
  const neo4jPassword = process.env.GRAPH_NEO4J_PASSWORD ?? DEFAULTS.neo4jPassword;
  const neo4jUri = process.env.GRAPH_NEO4J_URI ?? DEFAULTS.neo4jUri;
  const neo4jUsername = process.env.GRAPH_NEO4J_USERNAME ?? DEFAULTS.neo4jUsername;

  return Object.freeze({
    indexLagThresholdMinutes: parsePositiveInteger(
      process.env.GRAPH_INDEX_LAG_THRESHOLD_MINUTES,
      DEFAULTS.indexLagThresholdMinutes
    ),
    neo4jDatabase,
    neo4jEnabled: parseEnabledFlag(process.env.GRAPH_NEO4J_ENABLED),
    neo4jFallbackDatabase: process.env.GRAPH_NEO4J_FALLBACK_DATABASE ?? neo4jDatabase,
    neo4jFallbackEnabled: parseEnabledFlag(
      process.env.GRAPH_NEO4J_FALLBACK_ENABLED,
      DEFAULTS.neo4jFallbackEnabled
    ),
    neo4jFallbackPassword: process.env.GRAPH_NEO4J_FALLBACK_PASSWORD ?? neo4jPassword,
    neo4jFallbackUri: process.env.GRAPH_NEO4J_FALLBACK_URI ?? DEFAULTS.neo4jUri,
    neo4jFallbackUsername: process.env.GRAPH_NEO4J_FALLBACK_USERNAME ?? neo4jUsername,
    neo4jPassword,
    neo4jUri,
    neo4jUsername,
    recoveryMaxAttempts: parsePositiveInteger(
      process.env.GRAPH_RECOVERY_MAX_ATTEMPTS,
      DEFAULTS.recoveryMaxAttempts
    )
  });
}
/* c8 ignore stop */
