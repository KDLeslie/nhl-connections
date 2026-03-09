# Data Model: Store Player Relationships as a Graph (UC-37)

## Traceability References

- `CanonicalPlayerRecord` supports `FR-001a`, `FR-002`, `FR-002a`, `FR-007`, and `FR-008`.
- `TeammateRelationshipRecord` supports `FR-003`, `FR-003a`, `FR-004`, `FR-004a`, `FR-005`, `FR-006`, and `FR-006b`.
- `RelationshipUpdateBatch` supports `FR-009`, `FR-009a`, `FR-013`, `FR-013a`, `FR-014`, `FR-015`, `FR-017`, and `FR-017a`.
- `FailedRelationshipRecord` supports `FR-010`, `FR-010a`, `FR-011`, and `FR-011a`.
- `IndexingLagIncident` supports `FR-014a`, `FR-014b`, `FR-014c`, `FR-015a`, and `FR-017b`.

## Entity: NormalizedPlayerRecord

- **Description**: The normalized ingestion payload for one canonical player.
- **Fields**:
  - `canonicalPlayerId` (string, required)
  - `displayName` (string, required)
  - `normalizedName` (string, required)
  - `sourceAttributes` (object, optional)
- **Validation Rules**:
  - All required fields must be present before the player node may be created or updated.
  - `canonicalPlayerId` must resolve to one authoritative player identity for graph writes.

## Entity: NormalizedRelationshipEvidenceRecord

- **Description**: The normalized ingestion payload for one teammate-evidence context.
- **Fields**:
  - `playerAId` (string, required)
  - `playerBId` (string, required)
  - `supportingTeamId` (string, required)
  - `supportingSeasonLabel` (string, required)
  - `supportingGameId` (string, required)
  - `supportingGameType` (enum: `regular_season`, `playoff`, required)
  - `sourceAttributes` (object, optional)
- **Validation Rules**:
  - Every required evidence field must be present before the relationship may become active.
  - Duplicate evidence records for the same player pair and evidence context must consolidate into one active relationship record for that context.

## Entity: CanonicalPlayerRecord

- **Description**: The authoritative player identity used for graph storage and validation queries.
- **Fields**:
  - `canonicalPlayerId` (string, unique)
  - `displayName` (string)
  - `normalizedName` (string)
  - `status` (enum: `active`, `merged`, `retired_from_source`)
  - `lastSourceUpdateAt` (timestamp)
  - `lastGraphWriteAt` (timestamp)
- **Validation Rules**:
  - `canonicalPlayerId` must be unique and stable for graph relationships.
  - Only `active` canonical player records may receive new active teammate relationships.
  - `merged` records must not remain as separate active graph identities after conflict resolution.

## Entity: TeammateRelationshipRecord

- **Description**: The authoritative active teammate relationship between two canonical players.
- **Fields**:
  - `relationshipId` (string, unique)
  - `playerAId` (string)
  - `playerBId` (string)
  - `supportingTeamId` (string)
  - `supportingSeasonLabel` (string)
  - `supportingGameId` (string)
  - `supportingGameType` (enum: `regular_season`, `playoff`)
  - `relationshipStatus` (enum: `active`, `removed_from_active_use`)
  - `lastValidatedFromSourceAt` (timestamp)
  - `lastQueryReadyAt` (timestamp, nullable)
- **Validation Rules**:
  - `playerAId` and `playerBId` must reference distinct canonical players.
  - Active relationships require same-game overlap for the same team in a regular season or playoff NHL game.
  - Only one active relationship record may exist for the same canonical player pair and supporting evidence context.
  - Distinct qualifying evidence contexts for the same player pair may coexist only as separate supporting contexts, not as duplicate entries for the same pair-and-context combination.
  - `removed_from_active_use` relationships must not be returned for authoritative validation queries.
  - `removed_from_active_use` relationships remain audit-visible for reconciliation history rather than being treated as silently deleted records.

## Entity: RelationshipUpdateBatch

- **Description**: The ingestion unit that processes normalized player and game records into graph updates.
- **Fields**:
  - `batchId` (string, unique)
  - `sourceSnapshotId` (string)
  - `receivedAt` (timestamp)
  - `processingStatus` (enum: `received`, `processing`, `partially_failed`, `awaiting_recovery`, `query_ready`, `degraded_indexing`, `completed`)
  - `submittedRecordCount` (integer)
  - `successfulRecordCount` (integer)
  - `failedRecordCount` (integer)
  - `queryReadyAt` (timestamp, nullable)
- **Validation Rules**:
  - `query_ready` and `completed` require all active validation-facing changes for the batch to be indexed.
  - `partially_failed` requires `failedRecordCount > 0`.
  - `degraded_indexing` indicates writes succeeded but indexing exceeded the accepted operational threshold.
  - The accepted operational threshold for query-ready completion is 5 minutes from ingestion start for successful relationship updates.
  - `completed` requires either query-ready success or explicit completion of recovery/manual-intervention handling for every failed record in the batch.

## Entity: FailedRelationshipRecord

- **Description**: A relationship update that could not be written or reconciled and must remain visible for retry or operator review.
- **Fields**:
  - `failedRecordId` (string, unique)
  - `batchId` (string)
  - `affectedPlayerIds` (array of string, size 1..2)
  - `failureReason` (string)
  - `retryStatus` (enum: `pending`, `retrying`, `resolved`, `manual_intervention_required`)
  - `lastAttemptAt` (timestamp, nullable)
  - `resolvedAt` (timestamp, nullable)
- **Validation Rules**:
  - Every failed relationship write must belong to one batch.
  - `resolved` requires a successful recovery write or explicit operator closure.
  - `manual_intervention_required` is used only after retry logic cannot resolve the failure.
  - `manual_intervention_required` records remain visible for operator follow-up and must not be treated as silently dropped.

## Entity: IndexingLagIncident

- **Description**: The operational condition where graph writes exist but are not yet fully query-ready within the accepted threshold.
- **Fields**:
  - `lagIncidentId` (string, unique)
  - `batchId` (string)
  - `detectedAt` (timestamp)
  - `incidentStatus` (enum: `open`, `mitigating`, `resolved`)
  - `validationReadMode` (enum: `last_query_ready_state`)
  - `alertIssued` (boolean)
  - `resolvedAt` (timestamp, nullable)
- **Validation Rules**:
  - `validationReadMode` remains `last_query_ready_state` for the lifetime of the incident.
  - `alertIssued` must be `true` for every open or mitigating incident.
  - An incident may resolve only after query-ready indexing returns to the accepted threshold.
  - Once backlog clearance occurs, the incident must resolve within 10 minutes for the reliability target to be met.

## Relationships

- `CanonicalPlayerRecord` 1:0..* `TeammateRelationshipRecord` as either endpoint.
- `RelationshipUpdateBatch` 1:0..* `FailedRelationshipRecord`.
- `RelationshipUpdateBatch` 1:0..1 `IndexingLagIncident`.
- `RelationshipUpdateBatch` 1:0..* `NormalizedPlayerRecord`.
- `RelationshipUpdateBatch` 1:0..* `NormalizedRelationshipEvidenceRecord`.
- `RelationshipUpdateBatch` creates or updates 0..* `CanonicalPlayerRecord` and 0..* `TeammateRelationshipRecord`.
- `FailedRelationshipRecord` may resolve into one updated `TeammateRelationshipRecord` or an operator-closed non-write outcome.

## State Transitions

### Relationship update batch lifecycle
- `received -> processing` when ingestion begins.
- `processing -> query_ready` when writes and indexing complete within the accepted threshold.
- `processing -> partially_failed` when a subset of writes fails.
- `partially_failed -> awaiting_recovery` when failed records are queued for retry.
- `processing -> degraded_indexing` when indexing exceeds the operational threshold.
- `awaiting_recovery -> completed` when all failed records are resolved and indexed.
- `degraded_indexing -> completed` when indexing catches up and the batch becomes query-ready.

### Failed relationship record lifecycle
- `pending -> retrying` when recovery is attempted.
- `retrying -> resolved` when the relationship write succeeds or is explicitly closed after source reconciliation.
- `retrying -> manual_intervention_required` when automated retry cannot safely resolve the failure.

### Teammate relationship lifecycle
- `active` when supported by the latest canonical source and indexed for query use.
- `active -> removed_from_active_use` when the latest canonical source no longer supports the relationship.
- `removed_from_active_use` remains audit-visible but is excluded from authoritative validation queries.

### Indexing lag incident lifecycle
- `open -> mitigating` when degraded queued processing is active and catch-up work is underway.
- `mitigating -> resolved` when the graph returns to query-ready operation within the accepted threshold.

## Data Lifecycle Rules

- Neo4j remains the owner of NHL player graph data used for authoritative validation.
- SQLite ownership for identity, profile, social, and leaderboard data remains unchanged.
- Validation queries must read only active relationships from the last fully query-ready graph state during indexing lag.
- Validation queries that reference both fully indexed and not-yet-query-ready updates must answer from the last fully query-ready graph state until catch-up completes.
- Recovery processing must never make unresolved duplicate identities or stale unsupported relationships authoritative for gameplay validation.
