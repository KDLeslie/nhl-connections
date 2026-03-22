# Graph Maintenance Operations

For UC-38 daily scheduler operations, see [dataset-refresh-scheduler-operations.md](/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/docs/dataset-refresh-scheduler-operations.md).

## Environment

- `GRAPH_NEO4J_ENABLED=true` turns on the live Neo4j mirror for UC-37/UC-38 graph data.
- `GRAPH_NEO4J_DATABASE` selects the target Neo4j database name.
- `GRAPH_NEO4J_URI`, `GRAPH_NEO4J_USERNAME`, and `GRAPH_NEO4J_PASSWORD` reserve the production graph connection settings.
- `GRAPH_INDEX_LAG_THRESHOLD_MINUTES` controls when indexing degrades to `last_query_ready_state`.
- `GRAPH_RECOVERY_MAX_ATTEMPTS` reserves the retry budget for failed relationship writes.

## Privileged Interfaces

- `POST /api/admin/graph-ingestion/batches`
  - Accepts normalized player and same-game teammate evidence records.
  - Caller must provide `x-player-role: admin` or `x-player-role: backend_service`.
- `GET /api/admin/graph-ingestion/batches/:batchId`
  - Returns batch progress, failed-record diagnostics, and lag visibility.
- `POST /api/admin/graph-ingestion/batches/:batchId/retry-failures`
  - Retries all pending failed records or a selected subset.
- `GET /api/internal/validation/player-relationships`
  - Caller must provide `x-player-role: backend_service`.
  - Returns only active relationships from the current query-ready snapshot, or from the last query-ready snapshot while lag is open.

## Source Mapping Notes

- `canonicalPlayerId` is sourced from the NHL API `playerId`.
- `displayName` can be derived from `playerByGameStats.*.name.default` or from `player/{playerId}/landing` first/last name fields.
- `supportingGameId` maps to `gameId` or `id` from the NHL game payload.
- `supportingGameType` maps from NHL values `2 -> regular_season` and `3 -> playoff`.
- `supportingTeamId` maps from the NHL team `id`/`teamId`.
- `supportingSeasonLabel` normalizes `20252026`-style season IDs into `2025-2026`.

## Local Verification

1. Run `npm ci` at the repository root if dependencies are not installed.
2. Run `npm run coverage -w backend` to keep backend branch coverage at 100%.
3. Run `npm run lint` from the repository root.
4. Execute the UC-37 quickstart scenarios in [quickstart.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/037-player-relationship-graph/quickstart.md) against the in-process test harness or a local backend instance.
5. For a live graph test, start Neo4j, set `GRAPH_NEO4J_ENABLED=true`, and verify the backend can flush ingestion writes before the batch endpoint returns.

## Recovery And Lag Notes

- Failed relationship writes remain visible in batch status until retry resolves them or marks them `manual_intervention_required`.
- Indexing lag keeps validation in `last_query_ready_state` until `graphIndexMonitorJob.resolveLag(batchId)` promotes the lagged writes to the active query-ready snapshot.
- Stale relationships are removed from active query use when a later authoritative snapshot omits them for the same scoped player set.
