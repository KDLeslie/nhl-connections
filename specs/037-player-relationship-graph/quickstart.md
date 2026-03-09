# Quickstart: Store Player Relationships as a Graph (UC-37)

## Objective

Validate that normalized NHL player and game data is ingested into the authoritative graph as canonical player nodes and teammate relationships, that identity conflicts and partial failures are handled safely, and that indexing lag degrades validation behavior without exposing partial graph state.

## Preconditions

- Canonical player identity rules are available.
- Normalized source data is available with:
  - one batch of valid player and same-game teammate records
  - one batch containing duplicate or conflicting player identities
  - one batch where a subset of relationship writes can be forced to fail
  - one high-volume batch capable of producing indexing lag
- Approved admin or backend-service access is available for ingestion and recovery controls.
- Validation-query test harness can call the internal relationship-query interface.

## Validation Flow

### 1) Ingest valid relationship batch (AT-37-01)
1. Submit a relationship update batch containing canonical player records and valid same-game teammate evidence for regular season or playoff NHL games.
2. Wait for the batch to finish indexing.

Expected:
- Player graph nodes are created or updated for referenced canonical players.
- Teammate relationships are created or updated with evidence metadata.
- Batch reaches a query-ready or completed state.

### 2) Verify validation query uses the graph
1. Query the validation relationship interface for a player pair from the ingested batch.

Expected:
- The query returns `relationshipFound=true`.
- Evidence reflects the stored same-game teammate relationship.
- Response comes from the query-ready graph state.

### 3) Resolve duplicate or conflicting identities before writes (AT-37-02)
1. Submit a batch containing conflicting player identities.

Expected:
- Conflicted records are isolated for identity resolution.
- Unaffected records continue processing.
- No unresolved duplicate player identities become active in the graph.

### 4) Remove stale active relationship on source correction
1. Submit an initial batch that creates an active teammate relationship.
2. Submit a later canonical source batch where that relationship is no longer supported.
3. Query the validation relationship interface for the same player pair after reconciliation completes.

Expected:
- The unsupported relationship is removed from active validation-query use.
- Validation query no longer returns the stale relationship as active evidence.

### 5) Retry failed relationship writes (AT-37-03)
1. Submit a batch that forces a subset of relationship writes to fail.
2. Inspect batch status and failed-record diagnostics.
3. Resolve the underlying issue and trigger retry for failed records.

Expected:
- Successful writes remain available.
- Each failed record shows batch ID, affected player identities, failure reason, and retry status.
- Retry resolves the previously failed records or leaves them explicitly marked for manual intervention.

### 6) Degrade safely during indexing lag (AT-37-04)
1. Submit a high-volume batch that causes indexing lag.
2. While lag is active, issue validation relationship queries for both already query-ready data and newly written-but-not-yet-indexed data.

Expected:
- System enters degraded queued processing mode and raises an operational alert.
- Validation responses use the last fully query-ready graph state.
- Newly written but not yet indexed relationships are not exposed as authoritative validation results.

### 7) Verify recovery from indexing lag
1. Allow indexing catch-up to complete.
2. Re-run validation queries for data introduced during the lag window.

Expected:
- Batch status returns to query-ready or completed.
- Validation queries now use the current query-ready graph state.
- Relationships written during the lag window become available only after catch-up finishes.

### 8) Query-readiness performance verification
1. Run at least 10 representative ingestion batches under normal operating conditions.
2. Measure elapsed time from ingestion start to query-ready state for successful relationship updates.

Expected:
- At least 95% of successful relationship updates become query-ready within 5 minutes.

## Traceability

- UC: `UCs/UC-37.md`
- SC: `SCs/SC-37.md`
- AT: `ATs/AT-37.md`
- Spec: `specs/037-player-relationship-graph/spec.md`
- Plan: `specs/037-player-relationship-graph/plan.md`
- Research: `specs/037-player-relationship-graph/research.md`
- Data model: `specs/037-player-relationship-graph/data-model.md`
- Contract: `specs/037-player-relationship-graph/contracts/player-relationship-graph-api.md`
