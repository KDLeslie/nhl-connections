# Phase 0 Research: Store Player Relationships as a Graph (UC-37)

## Decision 1: Valid teammate evidence rule
- **Decision**: Store active teammate relationships only when both canonical players appeared in the same regular season or playoff NHL game for the same team.
- **Rationale**: This keeps graph storage aligned with the accepted validation rule already established for gameplay and prevents the graph from containing relationships that validation must later ignore.
- **Alternatives considered**:
  - Include preseason or any NHL game type: broadens graph semantics beyond the clarified validation rule.
  - Use roster-only overlap: creates relationships that are too weak for authoritative validation.

## Decision 2: Latest-source reconciliation policy
- **Decision**: Treat the latest canonical source snapshot as authoritative for active validation use and remove unsupported active teammate relationships during graph update processing.
- **Rationale**: This avoids stale relationships remaining queryable after source corrections and keeps validation deterministic.
- **Alternatives considered**:
  - Keep old and new relationships active together: risks contradictory validation outcomes.
  - Keep unsupported relationships only in the active graph with warning flags: still pollutes authoritative query results.

## Decision 3: Indexing-lag validation policy
- **Decision**: When indexing falls behind, validation continues against the last fully query-ready graph state until newer updates become query-ready.
- **Rationale**: This protects live gameplay from partial or inconsistent graph visibility while allowing ingestion to recover asynchronously.
- **Alternatives considered**:
  - Stop all validation until indexing catches up: too disruptive to active gameplay.
  - Allow validation on partially indexed writes: risks incomplete or non-deterministic answers.

## Decision 4: Identity-conflict handling strategy
- **Decision**: Continue processing unaffected records in a batch and isolate only conflicted records for canonical identity resolution.
- **Rationale**: This maintains ingestion throughput without permitting unresolved identities to contaminate graph data.
- **Alternatives considered**:
  - Pause the whole batch on any conflict: unnecessarily increases backlog and recovery time.
  - Write provisional identities first: violates graph integrity and complicates validation semantics.

## Decision 5: Failed-record diagnostics
- **Decision**: Persist batch ID, affected player identities, failure reason, and retry status for each failed relationship record.
- **Rationale**: These fields are sufficient for operator triage and deterministic retry handling without overcommitting the spec to raw-payload retention.
- **Alternatives considered**:
  - Log only aggregate failure counts: insufficient for targeted retry and audit.
  - Retain full raw payloads by default: more data than needed for the defined feature behavior.

## Decision 6: External feature surface
- **Decision**: Model the feature contracts around backend/admin ingestion controls, recovery retry controls, batch status inspection, and backend validation-query behavior rather than any new frontend UI.
- **Rationale**: UC-37 is backend-only and the constitution requires frontend changes only when user-facing components are actually in scope.
- **Alternatives considered**:
  - Invent a frontend admin console contract: outside current scope.
  - Leave contracts undocumented because the feature is internal: weakens testability and planning clarity.

## Decision 7: Testing strategy
- **Decision**: Cover the feature with integration tests for successful ingestion, conflict isolation, failed-write recovery, stale-relationship removal, and indexing-lag degradation, plus contract tests for any ingestion/recovery/status/query interfaces that change.
- **Rationale**: This satisfies the constitution’s integration-per-user-story and contract-when-interfaces-change requirements while mapping directly to AT-37-01 through AT-37-04.
- **Alternatives considered**:
  - Unit tests only: insufficient for cross-service ingestion and graph lifecycle behavior.
  - Performance-only checks without behavior coverage: misses integrity regressions.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
