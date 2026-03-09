# Phase 0 Research: Refresh NHL Connection Data Daily (UC-38)

## Decision 1: Refresh trigger ownership
- **Decision**: Use a backend-owned scheduled refresh job as the only normal initiator of the daily relationship-data update, with manual trigger capability limited to approved `admin` or internal service paths for operational recovery.
- **Rationale**: UC-38 is driven by a daily schedule, and backend-owned initiation keeps refresh timing authoritative while preserving restricted operational control.
- **Alternatives considered**:
  - Let gameplay clients initiate refreshes: violates scope and risks inconsistent timing.
  - Require only manual operator initiation: does not satisfy the daily scheduled trigger in the use case.

## Decision 2: Same-day source cutoff policy
- **Decision**: Each refresh includes all eligible source changes available up to the exact scheduled refresh start time; later-arriving changes wait for a subsequent refresh run.
- **Rationale**: This matches the clarification outcome and creates a clean, testable boundary for source inclusion within a batch-style daily update.
- **Alternatives considered**:
  - Introduce a pre-start buffer window: simpler operationally, but contradicts the accepted clarification.
  - Use previous-day-only cutoff: increases staleness without a user-value benefit.

## Decision 3: No-change publication behavior
- **Decision**: If a refresh finds no qualifying source changes, record the run as successful and keep the currently published dataset version active without creating a replacement version.
- **Rationale**: This matches the clarification outcome and avoids meaningless version churn while still providing an auditable successful refresh record.
- **Alternatives considered**:
  - Force a new version every day: adds version noise without changing authoritative data.
  - Treat no-change runs as skipped or incomplete: weakens operational traceability for the daily schedule.

## Decision 4: Failed-refresh fallback policy
- **Decision**: Preserve the last known good dataset as the only authoritative gameplay dataset whenever source fetches exhaust retries or integrity checks fail on the candidate dataset.
- **Rationale**: This is the safest interpretation of UC-38 extensions 2a and 5a and keeps gameplay validation trustworthy during refresh failure.
- **Alternatives considered**:
  - Expose partially updated candidate data after limited validation: risks inconsistent or incorrect match validation.
  - Suspend validation until the next successful refresh: too disruptive to availability.

## Decision 5: Overlap-safe validation routing
- **Decision**: Bind each active match to one published dataset version for its full validation context, while newly eligible matches may adopt a newer published dataset after publication completes.
- **Rationale**: This satisfies extension 4a and prevents mixed-version outcomes inside a live match without delaying adoption for new matches.
- **Alternatives considered**:
  - Switch all active matches immediately on publication: risks mid-match inconsistency.
  - Delay new matches until all active matches finish: unnecessarily blocks availability.

## Decision 6: Operator visibility scope
- **Decision**: Provide backend/admin-visible status for refresh-run outcome, active published dataset identity, fallback state, and failure reason, without introducing new player-facing UI in this feature.
- **Rationale**: UC-38 is backend-focused, but operational visibility is necessary to verify which dataset is active and why publication did or did not change.
- **Alternatives considered**:
  - Omit explicit status surfaces because the feature is internal: weakens auditability and testability.
  - Add a new frontend admin console now: outside current scope.

## Decision 7: Testing strategy
- **Decision**: Cover the feature with integration tests for successful scheduled refresh, fetch failure with retry and alerting, integrity-check publication blocking, no-change successful runs, and active-match overlap routing; add contract tests if refresh-control or status interfaces change.
- **Rationale**: This satisfies the constitution’s integration-per-user-story and contract-when-interfaces-change requirements while mapping directly to AT-38-01 through AT-38-04 plus clarification-derived cases.
- **Alternatives considered**:
  - Unit tests only: insufficient for the cross-service refresh lifecycle.
  - Performance-only validation: misses critical fallback and integrity behavior.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
