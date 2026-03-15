# Feature Specification: Refresh NHL Connection Data Daily

**Feature Branch**: `038-daily-connection-refresh`  
**Created**: 2026-03-09  
**Status**: Implemented (2026-03-15)  
**Input**: User description: "Create the specification for UC-38 from the UCs, SCs, and ATs artifacts for refreshing NHL connection data daily, scoped to UC-38 only."

## Clarifications

### Session 2026-03-09

- Q: What source-data cutoff should the daily refresh use for same-day changes? → A: Include all source changes available up to the exact refresh start time.
- Q: What is the maximum acceptable dataset staleness after the last successful published refresh? → A: 24 hours from the last successful published refresh.
- Q: What should happen when a daily refresh finds no qualifying source changes? → A: Keep the current published dataset and record the refresh run as successful with no publication change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publish a Fresh Daily Dataset (Priority: P1)

As a player starting or continuing a game session, I want the game to use a newly validated daily NHL relationship dataset so that teammate validation reflects recent roster and game changes.

**Why this priority**: UC-38 exists to keep gameplay validation current. If the daily dataset is not refreshed and published safely, the feature fails its primary purpose.

**Independent Test**: Trigger the daily refresh with valid source changes available, then verify that the system fetches changed records, validates and normalizes them, completes quality checks, publishes a new dataset version, and records completion details before that version is used for new validation requests.

**Acceptance Scenarios**:

1. **Given** the scheduled refresh time has been reached and source data is available, **When** the daily refresh runs successfully, **Then** the system fetches new or changed NHL records since the last successful update.
2. **Given** new or changed NHL records have been fetched, **When** the refresh processes them, **Then** the system validates and normalizes the records before they are eligible for publication.
3. **Given** validated refresh data has been applied to relationship storage, **When** post-refresh quality checks pass, **Then** the system publishes a new dataset version for live validation use.
4. **Given** a new dataset version has been published, **When** the refresh completes, **Then** the system records the completion time, publication status, and published dataset version.
5. **Given** the daily refresh finds no qualifying source changes, **When** the refresh run completes, **Then** the system records a successful run while keeping the currently published dataset version active.

---

### User Story 2 - Keep the Last Safe Dataset During Refresh Failures (Priority: P2)

As a player relying on fair match validation, I want failed daily refresh attempts to fall back to the last known good dataset so that gameplay remains available and trustworthy even when the update does not complete.

**Why this priority**: Reliability is the main safeguard around the daily refresh. A failed update must not replace safe validation data with stale partial data or an invalid new version.

**Independent Test**: Simulate a source-fetch failure and a separate integrity-check failure, then verify that retries and operational alerts occur where required, publication is blocked when necessary, and live validation continues using the last known good dataset.

**Acceptance Scenarios**:

1. **Given** the scheduled refresh starts and the source provider cannot be reached, **When** fetch attempts fail, **Then** the system retries according to the defined refresh policy before declaring the run unsuccessful.
2. **Given** fetch retries are exhausted without success, **When** the refresh run is marked unsuccessful, **Then** the system alerts operations and keeps the last known good dataset active for gameplay validation.
3. **Given** fetched data has been applied but integrity checks fail, **When** publication is evaluated, **Then** the system blocks publication of the candidate dataset and continues serving the previously published dataset.
4. **Given** a refresh run fails for either fetch or integrity reasons, **When** completion status is recorded, **Then** the recorded outcome clearly identifies the run as failed and preserves the currently active dataset version.

---

### User Story 3 - Preserve Match Consistency During Overlapping Updates (Priority: P3)

As a player in an active match, I want my match to continue using one consistent relationship dataset while a daily refresh is in progress so that validation results do not change mid-match.

**Why this priority**: Match consistency matters for fairness, but it depends on the refresh and fallback behavior already being defined.

**Independent Test**: Start one or more matches before the refresh begins, trigger the daily update during those matches, and verify that in-progress matches continue against one consistent dataset while newly eligible validation contexts can adopt the refreshed dataset only when safe.

**Acceptance Scenarios**:

1. **Given** one or more matches are active when the daily refresh begins, **When** the candidate dataset is being processed, **Then** in-progress matches continue using a consistent existing dataset version until their validation context ends.
2. **Given** a new dataset version has been published while earlier matches remain active, **When** a new match or other newly eligible validation context starts, **Then** it may use the refreshed dataset version without changing the version used by already active matches.
3. **Given** refresh processing overlaps live gameplay, **When** validation requests are handled during the overlap window, **Then** no single active match receives mixed-version validation results.

### Edge Cases

- The scheduler triggers when no new or changed NHL records are available; the system must still record a completed refresh outcome without publishing a misleading partial state.
- Source records are fetched successfully but contain malformed, deleted, corrected, or normalization-breaking relationship changes; the refresh must classify them within the validation pipeline, reject any unsafe candidate dataset, and keep the last known good dataset authoritative.
- A refresh run fails after some update processing has occurred; the active gameplay dataset must remain the last published safe version rather than any partially processed candidate state.
- A retry eventually succeeds after one or more failed fetch attempts; the system must continue the same daily refresh outcome without raising a false failure alert.
- Multiple matches are active across the publication boundary; each active match must retain one consistent dataset version for its full validation context even if newer matches begin on the refreshed version.
- A new refresh starts after the prior day's run failed; the system must attempt the new refresh normally while still preserving the last known good dataset until a newer safe version is published.

## Requirements *(mandatory)*

### Assumptions

- A scheduler already exists and can trigger one refresh attempt per planned daily update window.
- Access credentials for the NHL source data are valid when a scheduled refresh run begins.
- The ingestion and relationship-update pipeline is operational when the daily refresh run starts.
- The last known good dataset is the most recent successfully published dataset version that remains authoritative whenever the latest attempted refresh does not publish a replacement version.
- The active gameplay dataset should not remain more than 24 hours older than the last successful published refresh under normal operating conditions.
- Only validated and published dataset versions are eligible for authoritative gameplay validation.
- The daily refresh scope is limited to NHL relationship data used for teammate validation and does not change player profiles, account data, or match rules.
- "New or changed NHL source records" includes newly added records, corrected records, and removals or corrections that change which teammate relationships remain valid for gameplay validation.
- Each daily refresh evaluates source changes that are available up to the exact scheduled refresh start time; changes arriving after that point are handled by a later refresh run.
- If a refresh finds no qualifying source changes, the run is still considered successful, but the published dataset version does not change.
- Operations staff can receive and act on refresh failure alerts.
- Unless a more specific policy is defined elsewhere, newly started matches may use the most recently published safe dataset version, while in-progress matches keep the version they already started with until the match concludes, is abandoned, or otherwise stops accepting authoritative validation requests.

### Functional Requirements

- **FR-001**: The system MUST trigger one scheduled NHL connection-data refresh during each configured daily refresh window.
- **FR-001a**: Approved `admin` or internal backend recovery workflows MAY trigger an additional manual recovery refresh run outside the scheduled daily window, but those recovery runs MUST NOT replace the requirement for the scheduled daily refresh cadence.
- **FR-002**: Each daily refresh run MUST fetch new or changed NHL source records since the last successful update.
- **FR-002a**: Each daily refresh run MUST include all eligible source changes that are available up to the exact refresh start time and MUST defer later-arriving changes to a subsequent refresh run.
- **FR-003**: The system MUST validate and normalize fetched records before they are considered for publication.
- **FR-003a**: If fetched source data includes malformed records, corrections, or removals that cannot be normalized safely, the system MUST fail the candidate dataset before publication and preserve the last known good dataset as authoritative.
- **FR-004**: The system MUST apply validated refresh results to the NHL relationship dataset used for gameplay validation.
- **FR-005**: The system MUST run data quality and integrity checks on the candidate dataset before publication.
- **FR-006**: The system MUST publish a new dataset version for live validation use only after the candidate dataset passes the required checks.
- **FR-006a**: If a refresh run finds no qualifying source changes, the system MUST keep the current published dataset version active and record the run as successful without creating a replacement dataset version.
- **FR-007**: The system MUST record refresh-run metadata that includes the run start time, completion time, final status, and the dataset version that remains active after the run.
- **FR-007a**: The recorded refresh-run outcome MUST identify whether publication changed, the reason no replacement version was published when applicable, and whether the active dataset after the run is a newly published version or the last known good fallback.
- **FR-008**: If source data cannot be fetched, the system MUST retry the fetch according to the defined refresh retry policy before marking the run as failed.
- **FR-009**: If all permitted fetch retries fail, the system MUST mark the refresh run as failed, alert operations, and keep the last known good dataset active.
- **FR-010**: If post-refresh integrity checks fail, the system MUST block publication of the candidate dataset and continue serving the last published safe dataset.
- **FR-011**: A failed or incomplete refresh run MUST NOT expose a partially updated dataset for authoritative gameplay validation.
- **FR-012**: During overlap between a refresh run and active gameplay, the system MUST ensure each active match uses one consistent dataset version for all validation decisions within that match context.
- **FR-013**: The system MUST allow newly eligible validation contexts to adopt the newly published dataset version without changing the version already assigned to in-progress matches.
- **FR-014**: The system MUST preserve the identity of the active validation dataset so operators can determine whether gameplay is using a newly published version or the last known good fallback.
- **FR-014b**: Operator-visible active-dataset information MUST include the active dataset version identifier, its publication time, the source cutoff used for that version, whether it is serving as the newest published version or last known good fallback, and the refresh run that last confirmed that state.
- **FR-014a**: Under normal operating conditions, the active validation dataset MUST NOT exceed 24 hours of staleness measured from the completion time of the last successful published refresh.
- **FR-015**: If a daily refresh completes without a publishable new dataset, the system MUST preserve a clear record of why publication did not occur.
- **FR-016**: Under normal operation, the daily refresh MUST make the published daily dataset available in time for the next scheduled day of gameplay validation.
- **FR-016a**: For FR-016, "in time" MUST mean that at least 95% of successful daily refresh runs publish a validated dataset within 30 minutes of the scheduled refresh start.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping scheduling, source retrieval, normalization, publication control, and dataset-version management in backend-owned services; no new frontend behavior is required for this backend-focused feature.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing data ownership boundaries: SQLite-backed identity, profile, social, and leaderboard data remain unchanged, while NHL relationship and validation dataset ownership remains in the graph-validation domain.
- **CR-003 (Security)**: The feature MUST restrict manual refresh oversight, failure review, and operational alert handling to approved backend service paths and approved `admin` operational workflows, while preserving existing role boundaries for `admin`, `registered_user`, and `guest_user`.
- **CR-004 (Real-Time Integrity)**: Multiplayer validation MUST remain server-authoritative during refresh overlap, and this feature MUST prevent mixed-version validation outcomes within any active match.
- **CR-005 (Testing and CI)**: Automated coverage MUST include successful daily publication, fetch-failure retry and alert handling, integrity-check publication blocking, and overlap consistency before merge; contract coverage MUST be added if refresh-control or validation-version interfaces change.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-38.md` main success scenario, `SCs/SC-38.md` main success scenario narrative, and `ATs/AT-38.md` test AT-38-01; User Story 2 maps to `UCs/UC-38.md` extensions 2a and 5a, `SCs/SC-38.md` alternative scenarios 2a and 5a, and `ATs/AT-38.md` tests AT-38-02 and AT-38-03; User Story 3 maps to `UCs/UC-38.md` extension 4a, `SCs/SC-38.md` alternative scenario 4a, and `ATs/AT-38.md` test AT-38-04.
- **CR-007 (Documentation)**: Operational documentation MUST describe refresh timing expectations, fallback behavior, and overlap-consistency rules; source files touched during implementation MUST keep purpose headers and function-level documentation aligned with the constitution, and Storybook updates are not required unless a later scope adds operator-facing UI.

### Key Entities *(include if feature involves data)*

- **Daily Refresh Run**: One scheduled attempt to fetch, validate, and publish refreshed NHL relationship data, including its timing, status, and outcome details.
- **Candidate Dataset Version**: The not-yet-published result of a refresh run after fetched records have been validated, normalized, and applied for quality review.
- **Published Dataset Version**: The validated NHL relationship dataset version currently approved for authoritative gameplay validation.
- **Last Known Good Dataset**: The most recent published dataset version that remains safe to use whenever a newer refresh run fails or is blocked.
- **Match Validation Context**: The dataset-version assignment used by one active match so that all validations in that match remain consistent during overlap periods, ending only when the match concludes, is abandoned, or otherwise stops accepting authoritative validation requests.
- **Refresh Failure Alert**: The operational signal raised when a refresh run cannot fetch source data successfully or cannot publish a safe dataset.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 10 scheduled daily refresh runs with valid source changes, 100% fetch, validate, complete quality checks, and publish a new dataset version without exposing an unchecked dataset.
- **SC-002**: In acceptance testing of at least 20 simulated source-fetch failures, 100% follow the retry policy and 100% keep the last known good dataset active when retries are exhausted.
- **SC-003**: In acceptance testing of at least 20 simulated integrity-check failures, 100% block candidate-dataset publication and 100% preserve the previously published safe dataset for gameplay validation.
- **SC-004**: In acceptance testing of at least 25 overlap simulations involving active and newly started matches, 100% of active matches retain one consistent dataset version throughout the overlap window, and 0% of active matches receive mixed-version validation outcomes.
- **SC-005**: In acceptance testing of at least 10 representative successful daily refresh runs under normal operating conditions, at least 95% publish a validated dataset within 30 minutes of the scheduled refresh start.
- **SC-006**: In acceptance testing covering at least 7 consecutive days of normal operation, 100% of active validation datasets remain within 24 hours of the last successful published refresh.
- **SC-007**: In acceptance testing of at least 10 no-change daily refresh runs, 100% complete successfully without creating a replacement dataset version, and 100% preserve the previously authoritative published dataset as the active validation dataset.

## Implementation Notes

- UC-38 is implemented in the backend only, with admin refresh control routes, internal active-dataset inspection, refresh orchestration services, and overlap-safe dataset binding.
- Automated verification includes unit, contract, integration, and AT-38 acceptance coverage in `backend/tests/`.
