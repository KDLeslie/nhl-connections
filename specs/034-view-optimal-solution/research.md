# Phase 0 Research: View Optimal Solution (UC-34)

## Decision 1: Eligibility scope for optimal-solution view requests
- **Decision**: Allow viewing optimal solution for any completed solo game owned by the requesting player (not only most recent).
- **Rationale**: Supports post-game learning/review workflows while preserving straightforward ownership authorization.
- **Alternatives considered**:
  - Most-recent-only scope: too restrictive for review/history use.
  - Current-session-only scope: blocks legitimate historical review use cases.
  - Unspecified scope: leads to inconsistent implementation and test drift.

## Decision 2: Tie-handling for multiple minimum-length optimal paths
- **Decision**: Any valid minimum-length path is acceptable when multiple optimal paths exist.
- **Rationale**: Matches UC/AT intent and avoids over-constraining deterministic path selection where user value is path optimality, not path identity.
- **Alternatives considered**:
  - Deterministic canonical path only: adds selection complexity without user-level requirement.
  - Display all tied paths: expands scope and UI complexity.
  - Random path without validity/minimum guarantees: violates correctness.

## Decision 3: Performance target and measurement boundary
- **Decision**: At least 95% of valid available-solution requests must display within 1 second under normal operation.
- **Rationale**: Aligns to explicit clarifications and produces measurable acceptance criteria.
- **Alternatives considered**:
  - No explicit timing target: weak testability.
  - 2-second target: weaker user experience.
  - 500ms target: higher risk without stated requirement benefit.

## Decision 4: Temporary retrieval-failure handling policy
- **Decision**: Use a distinct temporary-unavailable outcome for recoverable retrieval interruption and allow manual retry.
- **Rationale**: Avoids conflating transient operational issues with invalid/unavailable-optimal states and enables user recovery.
- **Alternatives considered**:
  - Generic unavailable message for all causes: unclear guidance and reduced trust.
  - Infinite auto-retry: non-deterministic UX and timeout uncertainty.
  - One retry then generic unavailable: still conflates operational and validity semantics.

## Decision 5: Owner-only authorization behavior
- **Decision**: Only the owning player may request and view optimal solutions for completed solo games.
- **Rationale**: Enforces security boundary and follows constitutional role/access principles.
- **Alternatives considered**:
  - Any authenticated user can view any completed game solution: data exposure risk.
  - Owner + broad administrative override in this feature: unnecessary scope expansion.
  - Unspecified access: untestable and non-compliant.

## Decision 6: Read-only lifecycle guarantees for view and cancel actions
- **Decision**: Optimal-solution view and cancel interactions are strictly non-mutating for completed-game results.
- **Rationale**: Preserves authoritative completed state and prevents side effects from presentation actions.
- **Alternatives considered**:
  - Update result metadata as part of view flow: unnecessary state coupling.
  - Persist transient view state as gameplay outcome data: violates data-boundary intent.

## Decision 7: Ownership-denied non-disclosure semantics (FR-001c)
- **Decision**: Ownership-denied responses must expose only denial-class fields and must not include optimal-path content or path metadata (`optimalPath`, `minimumStepCount`, `startPlayer`, `endPlayer`, `solutionId`).
- **Rationale**: Prevents data leakage for non-owned completed games and makes security behavior objectively testable.
- **Alternatives considered**:
  - Generic forbidden response with unspecified payload shape: too ambiguous for non-disclosure verification.
  - Return partial metadata without path content: still leaks game/path information.
  - Hide details only at UI level: insufficient because API-level leakage remains possible.

## Decision 8: FR-015 policy-level conformance model
- **Decision**: Represent FR-015 as an explicit policy model using normal-operation scope, threshold `<=1000 ms`, percentile target `>=95%`, and evaluation window of at least 300 valid available-solution requests.
- **Rationale**: Per-request latency capture alone is not sufficient to prove aggregate policy conformance; explicit policy semantics are required for consistent validation and observability.
- **Alternatives considered**:
  - Store/display only per-request latency: cannot evaluate percentile conformance deterministically.
  - Use an unspecified "monitoring dashboard" concept: non-normative and not contract-testable.
  - Define only annual/long-term aggregate goals: too coarse for feature-level acceptance validation.

## Resolution Status

All planning-context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
