# Phase 0 Research: Create Optional Player Account

## Decision 1: Quantified throttling policy (FR-011, FR-021)
- **Decision**: Trigger throttling after 5 failed registration attempts within a rolling 10-minute window for the same identity signals; enforce a 15-minute cooldown and return retry eligibility in seconds.
- **Rationale**: Provides deterministic anti-abuse behavior and clear user recovery timing.
- **Alternatives considered**:
  - Unquantified “moderate” throttling: ambiguous and non-testable.
  - Strict lockout/manual unlock: too high friction for optional signup.

## Decision 2: Idempotency identity and window (FR-015)
- **Decision**: Define “identical” submission as same username + same case-insensitive email + same password input within a 10-minute window.
- **Rationale**: Prevents accidental duplicates while preserving deterministic retry outcomes.
- **Alternatives considered**:
  - Idempotency by idempotencyKey only: weaker behavior when clients omit key.
  - Unlimited-time dedupe: risks suppressing legitimate later registrations.

## Decision 3: Concurrent duplicate guarantee (FR-017)
- **Decision**: Concurrent submissions with same username/email identity pair across sessions/devices must result in at-most-one account creation.
- **Rationale**: Removes race-condition ambiguity and ensures account integrity.
- **Alternatives considered**:
  - Best-effort dedupe: non-deterministic under load.
  - Post-hoc reconciliation: creates temporary inconsistent identities.

## Decision 4: Security-vs-speed precedence (FR-018)
- **Decision**: Security controls (validation/throttling/duplicate suppression) take precedence over speed metric accounting; blocked submissions are excluded from completion-time KPI.
- **Rationale**: Prevents pressure to bypass security for performance reporting.
- **Alternatives considered**:
  - Include blocked requests in speed KPI: distorts success-path user metric and conflicts with control intent.

## Decision 5: Testing and observability alignment
- **Decision**: Require contract and integration scenarios that explicitly assert FR-011/015/017/018/021 semantics and observability-safe failure reporting.
- **Rationale**: Ensures congruence between specification and executable acceptance evidence.
- **Alternatives considered**:
  - Unit-only validation: insufficient cross-boundary assurance.
