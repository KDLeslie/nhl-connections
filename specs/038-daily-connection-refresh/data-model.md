# Data Model: Refresh NHL Connection Data Daily (UC-38)

## Traceability References

- `DailyRefreshRun` supports `FR-001`, `FR-001a`, `FR-002`, `FR-002a`, `FR-003`, `FR-003a`, `FR-005`, `FR-007`, `FR-007a`, `FR-008`, `FR-009`, `FR-010`, and `FR-015`.
- `CandidateDatasetVersion` supports `FR-003a`, `FR-004`, `FR-005`, `FR-006`, `FR-010`, and `FR-011`.
- `PublishedDatasetVersion` supports `FR-006`, `FR-006a`, `FR-014`, `FR-014a`, `FR-014b`, `FR-016`, and `FR-016a`.
- `MatchValidationBinding` supports `FR-012` and `FR-013`.
- `RefreshFailureAlert` supports `FR-009`, `FR-010`, and `FR-015`.

## Entity: DailyRefreshRun

- **Description**: One scheduled daily attempt, or one approved manual recovery attempt, to fetch, validate, and publish NHL relationship-data changes.
- **Fields**:
  - `refreshRunId` (string, unique)
  - `scheduledStartAt` (timestamp, required)
  - `actualStartAt` (timestamp, required)
  - `triggerType` (enum: `scheduled_daily`, `manual_recovery`, required)
  - `completedAt` (timestamp, nullable)
  - `runStatus` (enum: `scheduled`, `fetching`, `validating`, `applying_updates`, `quality_checking`, `published`, `completed_no_change`, `failed_fetch`, `failed_integrity`)
  - `sourceCutoffAt` (timestamp, required)
  - `activeDatasetVersionAfterRun` (string, required)
  - `activeDatasetStateAfterRun` (enum: `newly_published`, `last_known_good`, required)
  - `publicationChanged` (boolean, required)
  - `failureReason` (string, nullable)
- **Validation Rules**:
  - `triggerType=scheduled_daily` satisfies the daily refresh cadence requirement; `manual_recovery` may supplement but not replace that cadence.
  - `sourceCutoffAt` must equal the effective refresh start time for source eligibility.
  - `publicationChanged=false` is required when `runStatus=completed_no_change`.
  - `failureReason` is required when `runStatus` is `failed_fetch` or `failed_integrity`.
  - `activeDatasetVersionAfterRun` must identify the authoritative published dataset that remains active after the run ends.
  - `activeDatasetStateAfterRun` must distinguish whether the active dataset after the run is a newly published version or the last known good fallback.

## Entity: CandidateDatasetVersion

- **Description**: The refresh result being assembled and evaluated before publication.
- **Fields**:
  - `candidateVersionId` (string, unique)
  - `refreshRunId` (string, required)
  - `sourceWindowStartAt` (timestamp, required)
  - `sourceWindowEndAt` (timestamp, required)
  - `changeRecordCount` (integer, required)
  - `validationStatus` (enum: `pending`, `validated`, `failed_validation`)
  - `integrityStatus` (enum: `pending`, `passed`, `failed`)
  - `appliedAt` (timestamp, nullable)
- **Validation Rules**:
  - `sourceWindowEndAt` must not exceed `sourceCutoffAt` for the owning refresh run.
  - `integrityStatus=passed` is required before a candidate may become published.
  - A candidate with `failed_validation` or `failed` integrity must never become authoritative for gameplay validation.

## Entity: PublishedDatasetVersion

- **Description**: A validated NHL relationship dataset version approved for authoritative gameplay validation, including the last known good version retained when a newer attempted refresh does not publish a replacement.
- **Fields**:
  - `datasetVersionId` (string, unique)
  - `publishedAt` (timestamp, required)
  - `publishedFromRefreshRunId` (string, required)
  - `publicationStatus` (enum: `active`, `superseded`, `last_known_good`)
  - `sourceCutoffAt` (timestamp, required)
  - `stalenessDeadlineAt` (timestamp, required)
- **Validation Rules**:
  - Only one `active` dataset version may exist for new validation contexts at a time.
  - `stalenessDeadlineAt` must be no later than 24 hours after `publishedAt`.
  - A version may be marked `last_known_good` only when it is the most recent successfully published dataset and a newer attempted refresh failed or produced no publishable replacement.

## Entity: MatchValidationBinding

- **Description**: The authoritative dataset-version assignment used for one active match validation context.
- **Fields**:
  - `matchValidationBindingId` (string, unique)
  - `matchId` (string, required)
  - `datasetVersionId` (string, required)
  - `boundAt` (timestamp, required)
  - `bindingStatus` (enum: `active`, `released`)
  - `releasedAt` (timestamp, nullable)
- **Validation Rules**:
  - An active match may reference only one `datasetVersionId` at a time.
  - A binding remains `active` for the full validation context of that match, ending only when the match concludes, is abandoned, or otherwise stops accepting authoritative validation requests.
  - Newer published datasets do not change an already active binding.

## Entity: RefreshFailureAlert

- **Description**: The operator-visible signal emitted when a refresh run cannot safely publish a new authoritative dataset.
- **Fields**:
  - `alertId` (string, unique)
  - `refreshRunId` (string, required)
  - `alertType` (enum: `fetch_failure`, `integrity_failure`)
  - `raisedAt` (timestamp, required)
  - `alertStatus` (enum: `open`, `acknowledged`, `resolved`)
  - `activeDatasetVersionAtAlert` (string, required)
  - `summary` (string, required)
- **Validation Rules**:
  - Every failed fetch after retry exhaustion must create one `fetch_failure` alert.
  - Every integrity-blocked publication must create one `integrity_failure` alert.
  - `activeDatasetVersionAtAlert` must identify the authoritative dataset kept active for gameplay after the failure.

## Relationships

- `DailyRefreshRun` 1:0..1 `CandidateDatasetVersion`.
- `DailyRefreshRun` 1:1 `PublishedDatasetVersion` as the dataset remaining active after the run completes.
- `DailyRefreshRun` 1:0..1 `RefreshFailureAlert`.
- `PublishedDatasetVersion` 1:0..* `MatchValidationBinding`.
- `CandidateDatasetVersion` 0..1 becomes 1 `PublishedDatasetVersion` when published successfully.

## State Transitions

### Daily refresh lifecycle
- `scheduled -> fetching` when the scheduler starts the run.
- `fetching -> validating` when source records are fetched successfully.
- `validating -> applying_updates` when records pass normalization and validation.
- `applying_updates -> quality_checking` when candidate updates are ready for integrity review.
- `quality_checking -> published` when the candidate passes and becomes authoritative.
- `fetching -> failed_fetch` when retries are exhausted and the last known good dataset remains active.
- `quality_checking -> failed_integrity` when publication is blocked and the last known good dataset remains active.
- `fetching -> completed_no_change` when no qualifying source changes are found and the active dataset remains unchanged.

### Published dataset lifecycle
- `active -> superseded` when a newer validated dataset becomes the active version for new validation contexts.
- `active -> last_known_good` when it remains authoritative because a newer refresh failed or was blocked.
- `last_known_good -> superseded` when a later successful refresh publishes a newer active dataset.

### Match validation binding lifecycle
- `active` when a match begins or otherwise becomes eligible for authoritative validation against a published dataset version.
- `active -> released` when the match’s validation context ends.

### Refresh failure alert lifecycle
- `open -> acknowledged` when an operator has begun investigation.
- `acknowledged -> resolved` when the failure condition is cleared or superseded by a later successful refresh.

## Data Lifecycle Rules

- Neo4j remains the owner of NHL relationship data used for authoritative validation.
- SQLite ownership for identity, profile, social, and leaderboard data remains unchanged.
- Only published dataset versions may be used for authoritative gameplay validation.
- Candidate datasets remain non-authoritative until validation and integrity checks pass.
- If a refresh run finds no qualifying source changes, the currently active published dataset remains authoritative with no replacement version.
- If a refresh run fails, the last known good published dataset remains authoritative until a later successful publication occurs.
- Active matches continue using their bound dataset version even if a newer dataset is published during the match.
