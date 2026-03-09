# Contract: Player Relationship Graph Maintenance Interface (UC-37)

## Purpose

Define the externally visible backend behavior for ingesting normalized NHL relationship data into the authoritative player graph, recovering failed relationship writes, observing batch/indexing state, and serving validation-safe relationship queries.

## Traceability

- Interface `Submit Relationship Update Batch` supports `FR-001` through `FR-009a`.
- Interface `Get Relationship Update Batch Status` supports `FR-009a`, `FR-010`, `FR-010a`, `FR-011a`, `FR-013`, `FR-013a`, `FR-014`, `FR-014b`, `FR-015`, `FR-015a`, `FR-017`, and `FR-017a`.
- Interface `Retry Failed Relationship Records` supports `FR-011` and `FR-011a`.
- Interface `Validation-Safe Relationship Query` supports `FR-005`, `FR-006a`, `FR-006b`, `FR-012`, `FR-014a`, `FR-014c`, `FR-015`, `FR-016`, and `FR-017b`.

## Roles

- `admin`: initiate approved graph-ingestion and recovery operations and inspect operational status.
- `registered_user`: no direct access to graph-maintenance controls; receives gameplay behavior that depends on authoritative graph data.
- `guest_user`: no direct access to graph-maintenance controls; receives gameplay behavior that depends on authoritative graph data.
- `backend_service`: approved internal caller for ingestion and validation-query interfaces.

## Interfaces

### 1) Submit Relationship Update Batch

- **Method**: `POST`
- **Path**: `/api/admin/graph-ingestion/batches`
- **Caller Role**: approved `admin` or approved `backend_service`

#### Request Body
- `batchId` (string)
- `sourceSnapshotId` (string)
- `playerRecords` (array of normalized player input records)
  - required fields per item: `canonicalPlayerId`, `displayName`, `normalizedName`
  - optional fields per item: `sourceAttributes`
- `relationshipRecords` (array of normalized same-game teammate evidence records)
  - required fields per item: `playerAId`, `playerBId`, `supportingTeamId`, `supportingSeasonLabel`, `supportingGameId`, `supportingGameType`
  - optional fields per item: `sourceAttributes`

#### Request Policy Rules
- Only canonical same-game teammate evidence for regular season or playoff NHL games may create or update active relationships.
- Existing active relationships unsupported by the latest canonical source snapshot must be removed from active query use during reconciliation.
- "Removed from active query use" means the relationship is excluded from authoritative validation responses while remaining available for reconciliation history and audit review.
- Duplicate or conflicting identities must be isolated and resolved before affected writes finalize.
- Unaffected records may continue processing when only a subset of records is conflicted.
- Duplicate evidence records for the same player pair and evidence context must consolidate into one active relationship record for that context.

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `batchId` (string)
  - `processingStatus` (`received` | `processing`)
  - `acceptedForProcessing` = `true`
  - `submittedRecordCount` (integer)
  - `conflictedRecordIsolationEnabled` = `true`

### 2) Get Relationship Update Batch Status

- **Method**: `GET`
- **Path**: `/api/admin/graph-ingestion/batches/{batchId}`
- **Caller Role**: approved `admin` or approved `backend_service`

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `batchId` (string)
  - `processingStatus` (`processing` | `partially_failed` | `awaiting_recovery` | `query_ready` | `degraded_indexing` | `completed`)
  - `successfulRecordCount` (integer)
  - `failedRecordCount` (integer)
  - `queryReadyAt` (timestamp, nullable)
  - `validationReadMode` (`current_query_ready_state` | `last_query_ready_state`)
  - `lagIncidentOpen` (boolean)
  - `lagThresholdMinutes` = `5`
  - `failedRecords` (array, optional)
    - `failedRecordId` (string)
    - `affectedPlayerIds` (array of string)
    - `failureReason` (string)
    - `retryStatus` (`pending` | `retrying` | `resolved` | `manual_intervention_required`)

### 3) Retry Failed Relationship Records

- **Method**: `POST`
- **Path**: `/api/admin/graph-ingestion/batches/{batchId}/retry-failures`
- **Caller Role**: approved `admin` or approved `backend_service`

#### Request Body
- `retryMode` (`all_pending` | `selected_records`)
- `failedRecordIds` (array of string, optional when `retryMode=selected_records`)

#### Accepted Response
- **Status**: `202 Accepted`
- **Body**:
  - `batchId` (string)
  - `retryStarted` = `true`
  - `targetRecordCount` (integer)
  - `postRetryStatus` (`retrying` | `completed` | `manual_intervention_required`)
  - `unresolvedRecordsRemain` (boolean)

### 4) Validation-Safe Relationship Query

- **Method**: `GET`
- **Path**: `/api/internal/validation/player-relationships`
- **Caller Role**: approved `backend_service`

#### Query Parameters
- `playerAId` (string)
- `playerBId` (string)

#### Query Policy Rules
- Only active relationships backed by the latest canonical source may be returned.
- During indexing lag, responses must be served from the last fully query-ready graph state.
- Relationships removed from active use must not be returned as valid teammate evidence.
- Validation query callers do not depend on the admin batch-status interface; internal query-readiness state determines whether `queryReadMode` is `current_query_ready_state` or `last_query_ready_state`.
- If a query touches both fully indexed relationships and newer non-query-ready updates, the response must use only the last fully query-ready graph state until the newer batch becomes query-ready.

#### Success Response
- **Status**: `200 OK`
- **Body**:
  - `playerAId` (string)
  - `playerBId` (string)
  - `relationshipFound` (boolean)
  - `queryReadMode` (`current_query_ready_state` | `last_query_ready_state`)
  - `relationshipEvidence` (array, optional when `relationshipFound=true`)
    - `relationshipId` (string)
    - `supportingGameId` (string)
    - `supportingTeamId` (string)
    - `supportingSeasonLabel` (string)
    - `supportingGameType` (`regular_season` | `playoff`)

## Policy Rules

- Graph-maintenance interfaces are privileged and unavailable to normal gameplay users.
- Active relationships are created only from qualifying same-game teammate overlap in regular season or playoff NHL games.
- Latest-source reconciliation removes unsupported active relationships from authoritative validation use.
- Conflict isolation prevents unresolved duplicate identities from entering the active graph.
- Indexing lag forces validation queries to the last fully query-ready graph state until catch-up completes.
- Failed relationship records must retain batch ID, affected player identities, failure reason, and retry status.
- Lag observability must expose the lagging batch identifier, validation read mode, and incident-open state to approved operators.

## Behavioral Guarantees

- Successful relationship updates become query-ready only after indexing completes.
- Partial write failures do not discard successful writes from the same batch.
- Validation queries remain deterministic during indexing lag and recovery windows.
- Recovery retries can resolve failed records without exposing unresolved or stale relationships as authoritative.
- Records that still fail after retry remain operator-visible with `manual_intervention_required` rather than disappearing from review.

## Error Semantics

- Unauthorized or invalid-session admin requests return explicit authorization/session errors.
- Malformed batch or retry requests return explicit request-validation errors.
- Unknown `batchId` or `failedRecordId` values return scoped not-found errors.
- Active indexing lag does not return partial relationship data; it returns the last fully query-ready state instead.
