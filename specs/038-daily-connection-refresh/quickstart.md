# Quickstart: Refresh NHL Connection Data Daily (UC-38)

## Purpose

Validate the planned daily refresh behavior for UC-38 against the main success flow, failure paths, overlap handling, and clarification-derived operational rules before implementation tasks are generated.

## Prerequisites

- Approved backend refresh runner or test harness can trigger scheduled or manual recovery refresh runs.
- Test environment can simulate:
  - reachable and unreachable NHL source-provider behavior
  - candidate-dataset integrity pass and fail outcomes
  - active matches that request authoritative validation during refresh overlap
  - operator visibility into refresh-run status and active dataset identity
- A previously published dataset version exists to serve as the last known good fallback.

## Scenario 1: Successful Daily Refresh Publishes a New Dataset

1. Start with a published dataset version and new eligible NHL source changes available before the scheduled refresh start time.
2. Trigger the scheduled daily refresh run.
3. Observe fetch, validation, update-application, and quality-check progression.
4. Confirm publication of a new dataset version.
5. Inspect recorded completion metadata.

**Expected Results**

- The refresh includes all eligible source changes available at refresh start.
- The candidate dataset passes validation and integrity review.
- A new published dataset version becomes authoritative for newly eligible validation contexts.
- Completion metadata records run timing, final status, and active dataset version.

## Scenario 2: Source Fetch Failure Retries and Falls Back Safely

1. Start with a published last known good dataset.
2. Make the NHL source provider unavailable.
3. Trigger the scheduled daily refresh run.
4. Observe retry attempts until retry policy is exhausted.
5. Inspect the failed run status and any raised alert.

**Expected Results**

- Fetch retries occur before the run is marked failed.
- The run records `failed_fetch` behavior with a visible failure reason.
- An operator-visible failure alert is raised.
- The last known good dataset remains authoritative for gameplay validation.

## Scenario 3: Integrity Failure Blocks Publication

1. Start with a published last known good dataset.
2. Make source fetch and update application succeed.
3. Force the candidate dataset to fail integrity checks.
4. Inspect refresh-run status, active dataset state, and failure alert.

**Expected Results**

- The candidate dataset is never published.
- The run records an integrity-related failure outcome.
- The previously published dataset remains authoritative.
- Operators can inspect why publication was blocked.

## Scenario 4: Active Matches Remain Consistent During Refresh Overlap

1. Start one or more active matches bound to the current published dataset.
2. Trigger a daily refresh run while those matches remain active.
3. Publish a newer dataset successfully during the overlap window.
4. Request authoritative validation for both existing active matches and a newly started match.

**Expected Results**

- Existing active matches continue using their original dataset binding.
- Newly started matches may adopt the newer published dataset.
- No active match receives mixed-version validation outcomes during the overlap window.

## Scenario 5: No-Change Refresh Completes Successfully

1. Start with a published dataset version and no qualifying source changes available before the scheduled refresh start time.
2. Trigger the scheduled daily refresh run.
3. Inspect the run outcome and active dataset state.

**Expected Results**

- The run completes successfully with no publication change.
- No replacement published dataset version is created.
- The existing published dataset remains authoritative.
- The run is still recorded for daily operational traceability.

## Scenario 6: Freshness Window Remains Within 24 Hours

1. Observe daily refresh behavior across at least 7 consecutive days of normal operation.
2. Record each successful publication time and the active authoritative dataset over the same window.
3. Verify staleness against the 24-hour limit after each successful daily publication.

**Expected Results**

- The active validation dataset remains within 24 hours of the last successful published refresh.
- At least 95% of successful refresh runs publish within 30 minutes of scheduled start.
- Any breach of freshness expectations would be visible as an operational failure requiring follow-up.

## Execution Notes

- Start a refresh run through `POST /api/admin/dataset-refresh/runs` with an approved `admin` bearer token or the internal caller secret.
- Inspect run status through `GET /api/admin/dataset-refresh/runs/:refreshRunId`.
- Inspect authoritative dataset routing through `GET /api/internal/validation/active-dataset`.
- Backend automated coverage for UC-38 lives in `backend/tests/contract/datasetRefresh/`, `backend/tests/integration/datasetRefresh/`, `backend/tests/unit/`, and `backend/tests/acceptance/dataset-refresh.at-38.acceptance.test.js`.

## Operational Verification Guidance

- Verify a successful run records `publicationChanged: true` only when a new dataset is published.
- Verify a no-change run records success while keeping the prior published dataset version active.
- Verify failed fetch or integrity-blocked runs keep the last known good dataset authoritative and expose an open failure alert.
- Verify active matches keep their existing dataset binding after publication while new matches can adopt the newer dataset version.
