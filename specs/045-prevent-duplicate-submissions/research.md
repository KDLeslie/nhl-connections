# Phase 0 Research: Prevent Duplicate Player Submissions (UC-45)

## Decision 1: Canonical duplicate identity basis
- **Decision**: Duplicate checks use canonical player identity from validation outputs, not raw input text.
- **Rationale**: Prevents duplicate bypass via case/spacing/display-name variants.
- **Alternatives considered**:
  - Exact text matching only: ambiguity and bypass risk.
  - Normalized-name-only matching: weaker identity fidelity than canonical mapping.

## Decision 2: Multiplayer duplicate scope policy
- **Decision**: Multiplayer sessions use one match-wide shared used-player pool.
- **Rationale**: Preserves fairness and prevents alternating-player duplicate loopholes.
- **Alternatives considered**:
  - Per-participant pools: allows same player reuse across participants.
  - Mode-specific split: unnecessary policy complexity for UC-45 scope.

## Decision 3: FR-015 deterministic conflict precedence
- **Decision**: Near-simultaneous submissions on same canonical player are resolved by earliest server acceptance timestamp; if timestamp granularity ties, lexicographically smaller `submissionId` wins.
- **Rationale**: Removes race ambiguity and gives deterministic, auditable conflict outcomes.
- **Alternatives considered**:
  - First arrival only without tie-break rule: non-deterministic under equal timestamp granularity.
  - Random tie-break: inconsistent and hard to audit.

## Decision 4: FR-016 structured unavailable guidance semantics
- **Decision**: Temporary-unavailable rejection output must always include reason, immediate retry next-step, and unchanged-state expectation as structured required semantics.
- **Rationale**: Ensures user guidance quality is objective and contract-testable.
- **Alternatives considered**:
  - Generic free-text message only: incomplete and non-verifiable.
  - Optional guidance fields: inconsistent client behavior risk.

## Decision 5: D-001..D-003 explicit dependency/fallback policy
- **Decision**: Model and contract dependency policy explicitly: canonical identity resolution availability (D-001), used-player record availability (D-002), and fail-closed fallback trigger when either dependency is unavailable (D-003).
- **Rationale**: Converts implicit assumptions into verifiable requirement constraints.
- **Alternatives considered**:
  - Dependency assumptions only in narrative text: weak enforceability.
  - Fail-open fallback: violates duplicate-prevention fairness goals.

## Decision 6: Performance measurement basis for SC-006
- **Decision**: Maintain explicit measurement basis from finalized submit receipt to first visible rejection feedback across at least 200 duplicate-rejection events.
- **Rationale**: Keeps performance acceptance objective and reproducible.
- **Alternatives considered**:
  - No event-count basis: weak statistical confidence.
  - Client-only timing semantics: reduced cross-layer auditability.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
