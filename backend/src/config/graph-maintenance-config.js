/* Purpose: Centralize environment-backed defaults for UC-37 graph maintenance behavior. */

const DEFAULTS = Object.freeze({
  indexLagThresholdMinutes: 5,
  neo4jDatabase: 'neo4j',
  recoveryMaxAttempts: 3
});

function parseEnabledFlag(value) {
  return typeof value === 'string' && value.trim().toLowerCase() === 'true';
}

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Read graph-maintenance configuration from the environment.
 */
export function getGraphMaintenanceConfig() {
  return Object.freeze({
    indexLagThresholdMinutes: parsePositiveInteger(
      process.env.GRAPH_INDEX_LAG_THRESHOLD_MINUTES,
      DEFAULTS.indexLagThresholdMinutes
    ),
    neo4jDatabase: process.env.GRAPH_NEO4J_DATABASE ?? DEFAULTS.neo4jDatabase,
    neo4jEnabled: parseEnabledFlag(process.env.GRAPH_NEO4J_ENABLED),
    neo4jPassword: process.env.GRAPH_NEO4J_PASSWORD ?? 'change_me',
    neo4jUri: process.env.GRAPH_NEO4J_URI ?? 'neo4j://localhost:7687',
    neo4jUsername: process.env.GRAPH_NEO4J_USERNAME ?? 'neo4j',
    recoveryMaxAttempts: parsePositiveInteger(
      process.env.GRAPH_RECOVERY_MAX_ATTEMPTS,
      DEFAULTS.recoveryMaxAttempts
    )
  });
}
