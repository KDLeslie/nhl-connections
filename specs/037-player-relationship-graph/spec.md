# Feature Specification: Store Player Relationships as a Graph

**Feature Branch**: `037-player-relationship-graph`  
**Created**: 2026-03-09  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-37 from the UCs, SCs, and ATs artifacts for storing NHL player teammate relationships as a graph for efficient validation and traversal, scoped to UC-37 only."

## Clarifications

### Session 2026-03-09

- Q: Which teammate evidence should the graph store as valid relationship data for UC-37? → A: Store teammate relationships only for regular season and playoff NHL game overlap.
- Q: How should the graph handle relationships that are no longer supported by the latest canonical source data? → A: Latest source is authoritative; unsupported relationships are removed from active query use.
- Q: During indexing lag, what relationship data should validation queries use? → A: Continue validation on the last fully query-ready graph state until newer updates become query-ready.
- Q: When identity conflicts are detected in a batch, should unaffected records continue processing? → A: Continue the batch for unaffected records, and isolate only conflicted records for resolution.
- Q: What diagnostic details should be retained for each failed relationship record? → A: Log batch ID, affected player identities, failure reason, and retry status for each failed record.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publish Query-Ready Relationship Data (Priority: P1)

As a gameplay platform operator, I want normalized NHL player relationship data to be stored in graph form so that gameplay validation can use fast, reliable teammate lookups.

**Why this priority**: This is the core value of UC-37. If relationship data is not stored in a query-ready graph, downstream validation cannot operate efficiently or consistently.

**Independent Test**: Run an ingestion batch with normalized player and game records, then verify that the system creates or updates player nodes, creates or updates teammate edges with evidence metadata, completes indexing, and makes the resulting relationship data available for validation queries.

**Acceptance Scenarios**:

1. **Given** normalized NHL player and game data is ready for ingestion, **When** the ingestion process runs successfully, **Then** the system creates or updates player graph nodes for the canonical players referenced by the batch.
2. **Given** canonical player nodes and relationship evidence are available during ingestion, **When** the system processes valid teammate overlap, **Then** it creates or updates teammate graph edges with the required evidence metadata.
3. **Given** player nodes and teammate edges have been written, **When** graph indexing completes, **Then** the updated relationships become query-ready for adjacency and traversal use.
4. **Given** a completed ingestion batch with indexed relationship evidence, **When** the validation service checks whether two players were teammates, **Then** it retrieves the expected relationship result from the stored graph data.
5. **Given** existing player relationship data is already present, **When** updated source records are ingested, **Then** the stored graph representation is updated without creating duplicate relationship records for the same canonical players and evidence context.

---

### User Story 2 - Prevent Identity Conflicts from Polluting the Graph (Priority: P2)

As a data steward, I want duplicate or conflicting player identities to be resolved before relationship writes occur so that validation never relies on inconsistent player records.

**Why this priority**: Identity integrity is essential for trustworthy graph data, but it depends on the core ingestion flow already existing.

**Independent Test**: Ingest a batch containing duplicate or conflicting player identities, then verify that canonical identity rules are applied before relationship writes and that the final graph contains only one resolved identity per player.

**Acceptance Scenarios**:

1. **Given** an ingestion batch contains duplicate or conflicting player identities, **When** the system prepares graph updates, **Then** it resolves identities using canonical rules before any affected node or relationship write is finalized.
2. **Given** conflicting player identity records are resolved successfully, **When** the batch continues processing, **Then** the resulting graph contains one canonical identity for each affected player and no unresolved duplicates.

---

### User Story 3 - Recover Safely from Partial Write or Indexing Problems (Priority: P3)

As an operations owner, I want failed relationship writes and indexing lag to be handled explicitly so that the graph remains usable and recoverable during ingestion problems.

**Why this priority**: Failure handling protects reliability and recoverability, but it is secondary to first storing valid relationship data at all.

**Independent Test**: Simulate a batch with partial relationship-write failures and a separate high-volume batch that creates indexing lag, then verify that failed records are queued for recovery, operators are alerted when lag occurs, and validation continues using the best available graph state.

**Acceptance Scenarios**:

1. **Given** a subset of relationship writes fails during ingestion, **When** the batch completes, **Then** the failed records are logged with diagnostic context and queued for retry without discarding the successful writes.
2. **Given** failed relationship writes have been queued for recovery, **When** the underlying issue is resolved and recovery is run, **Then** the previously failed records are written successfully or remain clearly marked for further intervention.
3. **Given** ingestion volume exceeds indexing throughput, **When** indexing lag crosses the configured operational threshold, **Then** the system shifts to degraded queued processing behavior and emits an operational alert until the backlog clears.

### Edge Cases

- A player appears in incoming source data under multiple conflicting names or identifiers; the system must avoid writing relationships until one canonical identity is chosen.
- Identity conflicts affect only part of a batch; unaffected records must still complete ingestion while conflicted records are held back for resolution.
- The same teammate relationship appears multiple times in a batch because multiple source records support it; the system must avoid duplicating the stored relationship while preserving the supporting evidence context required for validation.
- A batch writes player records successfully but fails on a subset of relationship records; successful writes must remain available while failed records are isolated for retry.
- A previously active teammate relationship is absent from the latest canonical source update; the system must remove it from active query use so validation does not rely on stale relationships.
- Recovery processing retries a failed relationship record and it still cannot be written; the system must preserve failure visibility instead of silently dropping the record.
- Indexing lag begins while ingestion is still receiving new updates; the system must avoid uncontrolled backlog growth by shifting to queued processing behavior.
- Indexing lag can leave newer writes not yet query-ready; validation must keep using the last fully query-ready graph state until catch-up completes.
- Validation requests arrive while some failed relationship records are still awaiting recovery; the system must answer using the currently available graph data and must not present unreconciled records as confirmed relationships.

## Requirements *(mandatory)*

### Assumptions

- Source NHL data has already been extracted and normalized before this feature begins.
- Canonical player identifiers and identity-resolution rules already exist and can be applied before relationship writes.
- The gameplay validation flow already depends on stored teammate relationships and will consume the graph data produced by this feature.
- For this feature, a valid stored teammate relationship exists only when both players appeared in the same regular season or playoff NHL game for the same team.
- The latest canonical source snapshot is authoritative for active validation queries, so unsupported prior relationships must not remain active after updates are processed.
- During indexing lag, validation continues against the last fully query-ready graph state rather than partially indexed fresh updates.
- When identity conflicts appear in a batch, unaffected records continue processing while only conflicted records are isolated for resolution.
- Relationship evidence must be retained well enough to support downstream validation and explanation use cases, but this feature does not define new player-facing evidence presentation.
- Operational teams can observe ingestion health and act on alerts generated for recovery or indexing lag conditions.
- Failed relationship records retain batch ID, affected player identities, failure reason, and retry status so operators can retry or escalate them consistently.

### Terminology

- **Normalized player record**: An ingestion input that includes the canonical player identifier, display name, normalized name, and any source fields required to decide whether the player node must be created or updated.
- **Normalized relationship evidence record**: An ingestion input that includes the two canonical player identifiers plus the supporting team, season label, game identifier, and game type used to justify a teammate relationship.
- **Active query use**: Relationship data that authoritative gameplay validation is allowed to return as current teammate evidence.
- **Query-ready graph state**: The most recent indexed graph state that authoritative validation may use for adjacency or traversal queries.
- **Currently available graph data**: The authoritative graph data visible to validation at the time of a query; during indexing lag this means the last fully query-ready graph state, not newly written but unindexed updates.
- **Recovery processing**: The full remediation flow for failed relationship records, including retry attempts and any required escalation.
- **Retry**: An automated or operator-triggered attempt to write previously failed relationship records again after the underlying issue is corrected.
- **Manual intervention**: The required operator follow-up state for a failed relationship record when retry attempts cannot safely resolve it.

### Functional Requirements

- **FR-001**: The system MUST accept normalized NHL player and game records as input for relationship graph updates.
- **FR-001a**: Each normalized player record MUST identify its canonical player, display name, and normalized name, and each normalized relationship evidence record MUST identify both canonical players plus the supporting team, season label, game identifier, and game type required for teammate validation.
- **FR-002**: The system MUST create or update a graph-represented player record for each canonical player referenced by an ingested relationship update.
- **FR-002a**: If an ingested canonical player is not already present in the graph, the system MUST create a new player node; if the canonical player already exists, the system MUST update that existing player node rather than create a second active identity.
- **FR-003**: The system MUST create or update teammate relationships between canonical players only when ingested evidence shows that both players appeared in the same regular season or playoff NHL game for the same team.
- **FR-003a**: When multiple normalized evidence records support the same canonical player pair and evidence context, the system MUST consolidate them into one active relationship record for that context; when distinct qualifying evidence contexts exist for the same pair, the system MUST preserve those contexts without duplicating the same active pair-and-context record.
- **FR-004**: Each stored teammate relationship MUST retain the supporting evidence metadata needed for downstream validation and audit.
- **FR-004a**: The required supporting evidence metadata for each active teammate relationship MUST include the supporting team, season label, game identifier, and game type.
- **FR-005**: After successful ingestion, the system MUST make updated player relationships available for adjacency and traversal queries used by gameplay validation.
- **FR-006**: When incoming records reference an existing canonical player or relationship, the system MUST update the existing stored graph representation rather than creating an unresolved duplicate.
- **FR-006a**: When the latest canonical source no longer supports an existing active teammate relationship, the system MUST remove that relationship from active validation-query use during graph update processing.
- **FR-006b**: "Remove from active validation-query use" MUST mean that the relationship is no longer returned as current teammate evidence for gameplay validation, while remaining audit-visible for reconciliation history rather than being treated as a silently deleted record.
- **FR-007**: If duplicate or conflicting player identities are detected during ingestion, the system MUST apply canonical identity-resolution rules before finalizing affected player or relationship writes.
- **FR-007a**: When duplicate or conflicting identities are limited to a subset of batch records, the system MUST continue processing unaffected records and isolate only the conflicted records for identity resolution.
- **FR-008**: The system MUST prevent unresolved duplicate identities for the same player from being written into the stored relationship graph.
- **FR-009**: If a subset of relationship writes fails during a batch, the system MUST preserve successful writes and isolate failed records for recovery processing.
- **FR-009a**: Relationship update batches MUST use explicit statuses for `received`, `processing`, `partially_failed`, `awaiting_recovery`, `query_ready`, `degraded_indexing`, and `completed`, and each status MUST represent the batch lifecycle conditions defined in the feature data model.
- **FR-010**: For each failed relationship write, the system MUST record the batch ID, affected player identities, failure reason, and retry status for retry or operator review.
- **FR-010a**: Operational observability for failed relationship writes MUST include failure-reason counts, affected batch identifiers, retry-status visibility, and operator-visible records for unresolved failures.
- **FR-011**: The system MUST support retry processing for failed relationship records after the underlying issue is corrected.
- **FR-011a**: If repeated retry attempts still cannot resolve a failed relationship record, the system MUST keep that record visible with a `manual intervention required` outcome and MUST NOT treat it as silently dropped or successfully recovered.
- **FR-012**: Validation services MUST be able to continue querying the currently available graph data while failed relationship records are awaiting recovery.
- **FR-013**: The system MUST detect when indexing lag exceeds the configured operational threshold for timely validation queries.
- **FR-013a**: For this feature, the indexing-lag threshold is exceeded when successful writes from a batch have not become query-ready within 5 minutes of ingestion start.
- **FR-014**: When indexing lag exceeds the configured threshold, the system MUST shift ingestion into degraded queued processing behavior and emit an operational alert.
- **FR-014a**: During degraded queued processing caused by indexing lag, validation services MUST continue to use the last fully query-ready graph state until newer relationship updates become query-ready.
- **FR-014b**: During indexing lag, operational observability MUST expose the lagging batch identifier, current validation read mode, and whether the incident is still open or mitigating.
- **FR-014c**: If a validation query depends on records from both a fully query-ready batch and a newer degraded batch, the system MUST answer using only the last fully query-ready graph state until the newer batch becomes query-ready.
- **FR-015**: After indexing recovers to the accepted operating range, the system MUST resume normal processing behavior without requiring data re-entry.
- **FR-015a**: After backlog clearance, the system MUST return from degraded queued processing to normal query-ready operation within 10 minutes.
- **FR-016**: The system MUST preserve the consistency of stored player identities and teammate relationships across initial ingestion, update ingestion, and recovery ingestion.
- **FR-017**: Under normal operating conditions, the system MUST make successful relationship updates query-ready before those updates become eligible for authoritative gameplay validation queries.
- **FR-017a**: For FR-017, "successful relationship updates" means relationship updates whose writes complete without unresolved identity conflict or unrecovered write failure, and at least 95% of those updates MUST become query-ready within 5 minutes of ingestion start.
- **FR-017b**: Under normal operating conditions, at least 95% of authoritative gameplay validation queries against query-ready relationship data MUST complete within 1 second of query initiation.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping ingestion, identity resolution, relationship storage, indexing coordination, and validation-query access in backend-owned services; no frontend changes are required for this backend-only feature.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing data ownership boundaries: identity, profile, and social data remain outside this feature's scope, while NHL player relationship and validation data remain within the gameplay graph domain; SQLite ownership remains unchanged and Neo4j-backed relationship ownership remains unchanged.
- **CR-003 (Security)**: The feature MUST restrict graph-write and recovery operations to approved backend service paths and approved `admin` operational workflows, MUST preserve role boundaries for `admin`, `registered_user`, and `guest_user`, and MUST not expose privileged ingestion controls to gameplay users.
- **CR-004 (Real-Time Integrity)**: Multiplayer validation MUST continue to use server-authoritative relationship data, and this feature MUST not allow partially failed ingestion or indexing lag to create conflicting relationship answers across active matches.
- **CR-005 (Testing and CI)**: Automated coverage MUST include successful graph ingestion, canonical identity conflict handling, partial relationship-write recovery, and indexing-lag degradation before merge; contract coverage MUST be added if validation-query interfaces or ingestion control interfaces change.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-37.md` main success scenario, `SCs/SC-37.md` main success scenario narrative, and `ATs/AT-37.md` test AT-37-01; User Story 2 maps to `UCs/UC-37.md` extension 2a, `SCs/SC-37.md` alternative scenario 2a, and `ATs/AT-37.md` test AT-37-02; User Story 3 maps to `UCs/UC-37.md` extensions 3a and 4a, `SCs/SC-37.md` alternative scenarios 3a and 4a, and `ATs/AT-37.md` tests AT-37-03 and AT-37-04.
- **CR-007 (Documentation)**: Backend documentation MUST describe graph-ingestion behavior, recovery expectations, and indexing-lag operations; source files touched during implementation MUST keep purpose headers and function-level documentation in line with the constitution, and Storybook updates are not required unless this backend-only scope later adds new frontend components.

### Traceability Notes

- **TR-001**: `FR-001` through `FR-005` map to `UCs/UC-37.md` main success scenario, `SCs/SC-37.md` main success scenario narrative, `ATs/AT-37.md` AT-37-01, `data-model.md` entities `CanonicalPlayerRecord` and `TeammateRelationshipRecord`, and contract interface `Submit Relationship Update Batch`.
- **TR-002**: `FR-006` through `FR-008` map to `UCs/UC-37.md` extension 2a, `SCs/SC-37.md` alternative scenario 2a, `ATs/AT-37.md` AT-37-02, `data-model.md` entity `CanonicalPlayerRecord`, and contract interface `Submit Relationship Update Batch`.
- **TR-003**: `FR-009` through `FR-011a` map to `UCs/UC-37.md` extension 3a, `SCs/SC-37.md` alternative scenario 3a, `ATs/AT-37.md` AT-37-03, `data-model.md` entities `RelationshipUpdateBatch` and `FailedRelationshipRecord`, and contract interfaces `Get Relationship Update Batch Status` and `Retry Failed Relationship Records`.
- **TR-004**: `FR-012` through `FR-017b` map to `UCs/UC-37.md` extension 4a plus the main validation-readiness flow, `SCs/SC-37.md` alternative scenario 4a plus the normal-operation readiness expectations, `ATs/AT-37.md` AT-37-04, `data-model.md` entities `RelationshipUpdateBatch`, `TeammateRelationshipRecord`, and `IndexingLagIncident`, and contract interfaces `Get Relationship Update Batch Status` and `Validation-Safe Relationship Query`.

### Key Entities *(include if feature involves data)*

- **Normalized Player Record**: The ingestion input for one canonical player, including the canonical player identifier, display name, and normalized name required to create or update a player node.
- **Normalized Relationship Evidence Record**: The ingestion input for one qualifying teammate-evidence context, including both canonical players plus the supporting team, season label, game identifier, and game type.
- **Canonical Player Record**: The single authoritative player identity used when storing and querying teammate relationships.
- **Teammate Relationship Record**: The stored relationship between two canonical players, including the supporting evidence needed for validation and audit.
- **Relationship Update Batch**: A set of normalized player and game records processed together to create or update stored graph data.
- **Failed Relationship Record**: A relationship update that could not be written successfully and is retained with batch ID, affected player identities, failure reason, and retry status for recovery processing.
- **Indexing Lag Incident**: An operational condition where relationship data has been written but has not yet reached the query-ready state within the accepted threshold.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 10 representative ingestion batches, 100% of valid input records produce queryable player and teammate relationship data without unresolved duplicate identities.
- **SC-002**: In acceptance testing of at least 50 duplicate or conflicting identity cases, 100% are resolved or blocked before graph writes, and 0% result in unresolved duplicate player identities in stored relationship data.
- **SC-003**: In acceptance testing of at least 50 simulated partial relationship-write failures, 100% of failed records are logged for recovery, and 100% of successful records from the same batch remain queryable.
- **SC-004**: In acceptance testing of at least 25 recovery batches, at least 95% of previously failed records are successfully written after the underlying issue is removed, and 100% of unrecovered records remain visible for operator follow-up.
- **SC-005**: In acceptance testing of at least 10 indexing-backlog simulations, 100% of lag incidents trigger degraded queued processing behavior and an operational alert, and 100% return to normal processing within 10 minutes after backlog clearance.
- **SC-006**: In a representative test set of at least 500 validation queries against newly ingested relationship data under normal operating conditions, at least 95% complete using query-ready relationship data within 1 second of query initiation.
