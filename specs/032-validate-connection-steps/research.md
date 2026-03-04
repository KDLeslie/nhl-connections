# Phase 0 Research: Validate Each Step of Connection (UC-32)

## Decision 1: Submission eligibility for player identity
- **Decision**: Allow final step submission only when the selected player is recognized as an NHL player identity.
- **Rationale**: Prevents ambiguous validation outcomes and keeps teammate-check paths aligned to canonical player identities.
- **Alternatives considered**:
  - Submit then reject unrecognized players: adds avoidable server churn and weaker UX guidance.
  - Merge unrecognized with generic invalid-step outcome: reduces diagnostic clarity and test precision.

## Decision 2: Teammate validation rule source
- **Decision**: Use a rule profile bound to the active match/challenge to determine teammate eligibility.
- **Rationale**: Supports explicit per-match rule variation while retaining deterministic validation inside each active challenge.
- **Alternatives considered**:
  - Global fixed rule only: conflicts with clarified requirement that rules differ per match.
  - User-selected rule at submit time: risks inconsistency mid-challenge and harder replayability.

## Decision 3: Rule-profile visibility policy
- **Decision**: Show the active teammate-rule profile at challenge start and keep it visible during step submission.
- **Rationale**: Reduces avoidable invalid submissions and ensures validation behavior is understandable and testable.
- **Alternatives considered**:
  - Show once then hide: weaker in-flow guidance.
  - Reveal only after rejection: reactive and increases confusion.

## Decision 4: Transient dependency outage handling
- **Decision**: Retry teammate-data validation for up to 2 seconds; if unresolved, return temporary-unavailable outcome and require manual resubmission.
- **Rationale**: Balances resilience for short outages with deterministic user control and bounded request lifecycle.
- **Alternatives considered**:
  - Immediate failure with no retry: higher visible failure rate for brief outages.
  - Unlimited retry/queue-later processing: non-deterministic completion timing and harder cancellation semantics.

## Decision 5: Feedback latency target
- **Decision**: Require accept/reject feedback within 1 second for at least 95% of finalized submissions under normal operation.
- **Rationale**: Provides a measurable UX target aligned to clarified expectation and acceptance-testability.
- **Alternatives considered**:
  - No explicit target: weak completion signal.
  - 2-second p95 target: lower UX quality than clarified expectation.

## Decision 6: Cancellation semantics
- **Decision**: Treat cancellation as terminal for the in-progress draft submission attempt and do not emit validation outcome.
- **Rationale**: Matches UC-32 extension behavior and preserves chain/state integrity.
- **Alternatives considered**:
  - Soft-cancel with background validation: surprising behavior and contradictory to extension 1a.
  - Cancel disabled near submit: increases accidental validation events.

## Decision 7: Duplicate rapid-submit conflict behavior
- **Decision**: Enforce one authoritative outcome per finalized submission attempt and keep chain unchanged for rejected duplicates.
- **Rationale**: Prevents accidental multi-advance states and preserves deterministic progression in rapid user interaction.
- **Alternatives considered**:
  - Process every rapid submit independently: risks race conditions and inconsistent chain updates.
  - Block UI without backend guard: insufficient for authoritative guarantees.

## Resolution Status

All Technical Context unknowns and clarification-derived policy choices are resolved. No `NEEDS CLARIFICATION` items remain.
