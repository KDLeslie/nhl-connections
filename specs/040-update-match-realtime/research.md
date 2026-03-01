# Phase 0 Research: Update Matches in Real Time (UC-40)

## Decision 1: Encode FR-014 action validity as explicit receive-time criteria
- **Decision**: Action validity is explicitly defined and evaluated at receive time using four required checks: turn ownership, timer-state eligibility, session validity, and gameplay-rule constraints.
- **Rationale**: Removes ambiguity in "first valid" conflict handling and makes contract behavior reviewable.
- **Alternatives considered**:
  - Implicit validity language only: reviewer ambiguity and inconsistent implementation risk.
  - Post-resolution validity checks: increases rollback risk and state complexity.

## Decision 2: Expose FR-016 operational signals through explicit query interface
- **Decision**: Provide a post-match operational-signal retrieval interface with filterable signal types (`ordering_anomaly`, `resync_delay`, `outage_action_rejection`).
- **Rationale**: FR-016 requires signals to be available for post-match review; explicit contract operations avoid hidden/internal-only ambiguity.
- **Alternatives considered**:
  - Internal-only logs with no contract interface: insufficient external availability semantics.
  - Ad hoc export files: weak discoverability and inconsistent review workflow.

## Decision 3: Surface FR-017 quantified policy as interface-observable guarantee
- **Decision**: Publish degraded-network reliability policy values (`degradationWindowMinutes=5`, `resyncTargetSeconds=10`, `requiredComplianceRatePercent=95`) and measured outcomes via a match reliability summary interface.
- **Rationale**: Makes FR-017 objectively reviewable and congruent across spec, data model, and contracts.
- **Alternatives considered**:
  - Keep values only in spec text: not externally observable at contract level.
  - Derive implicitly from raw metrics only: reviewers must infer policy, reducing congruence confidence.

## Decision 4: Preserve existing deterministic real-time behavior
- **Decision**: Keep established behavior: 100 ms batching, first valid server-received conflict resolution, no separate disconnect-timeout removal, rejoin allowed only before timer-based loss, stale-version rejection.
- **Rationale**: These are already clarified and consistent with current FR set.
- **Alternatives considered**:
  - Revisit policy defaults: unnecessary scope churn with no new requirement driver.

## Decision 5: No unresolved technical-context clarifications remain
- **Decision**: All plan/design unknowns are resolved for this iteration.
- **Rationale**: Required congruence gaps are now directly represented in design artifacts.
- **Alternatives considered**:
  - Defer to task phase: would leave known FR-congruence gaps unresolved.
