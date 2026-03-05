# Phase 0 Research: View Full Connection Path (UC-33)

## Decision 1: Per-step detail level for displayed path
- **Decision**: Display each step with player name plus teammate context (team and overlap season).
- **Rationale**: Preserves educational value from UC-33 while staying concise enough for path readability.
- **Alternatives considered**:
  - Names only: too little learning context.
  - Full player stat cards: high visual noise and lower scan speed.
  - User-toggle compact/detailed mode: extra complexity beyond UC/AT scope.

## Decision 2: Readability semantics policy (FR-005b)
- **Decision**: Treat readability as a normative requirement requiring explicit step-order indicators and preserved full-sequence visibility (no hidden middle segments in the baseline full-path view).
- **Rationale**: Removes ambiguity from "readable" wording and ensures objective cross-team review criteria.
- **Alternatives considered**:
  - Keep readability qualitative only: too subjective for requirement-level validation.
  - Allow implicit truncation by default: conflicts with full-sequence visibility guarantee.

## Decision 3: Path display performance target
- **Decision**: For valid path requests in normal operation, show the full path within 1 second for at least 95% of requests.
- **Rationale**: Converts responsiveness into a measurable acceptance target aligned to clarified UX expectations.
- **Alternatives considered**:
  - No explicit target: weak testability.
  - 2-second threshold: lower UX quality than clarified requirement.
  - 500ms threshold: higher risk without added user-value requirement.

## Decision 4: View scope across completed attempts
- **Decision**: Allow viewing full path for any completed attempt owned by the requesting player.
- **Rationale**: Supports review/learning workflows while preserving straightforward owner-based authorization.
- **Alternatives considered**:
  - Most-recent attempt only: unnecessarily restrictive.
  - Current-session-only attempts: conflicts with post-session review value.
  - Unspecified scope: increases ambiguity and inconsistent implementations.

## Decision 5: Temporary retrieval-failure behavior (FR-014a)
- **Decision**: `temporary_unavailable` applies only when interruption is recoverable and the attempt remains eligibility-unchanged (otherwise-valid completed attempt still in scope), with explicit manual retry guidance.
- **Rationale**: Prevents conflating temporary operational interruptions with invalid/incomplete attempt states and makes retry semantics defensible.
- **Alternatives considered**:
  - Merge with invalid/incomplete: hides root cause and weakens corrective guidance.
  - Unbounded auto-retry: non-deterministic completion timing.
  - Single retry then invalid/incomplete: still conflates operational and validity semantics.

## Decision 6: Accessibility scope for this feature
- **Decision**: No additional accessibility requirements are introduced within this feature scope.
- **Rationale**: Matches explicit clarification decision; prevents hidden scope expansion during planning.
- **Alternatives considered**:
  - Add keyboard + screen reader baseline now: beneficial but out-of-scope per clarification.
  - Defer as unspecified: weaker traceability than explicit no-additional-requirements statement.

## Decision 7: Contract and integration pattern
- **Decision**: Expose read-only full-path retrieval and explicit close/cancel interfaces under existing solo-practice result endpoints, with owner authorization and deterministic non-mutating behavior.
- **Rationale**: Aligns with existing web-service patterns in this repo and supports contract + integration testability for UC-33 scenarios.
- **Alternatives considered**:
  - UI-only contract with no API semantics: insufficient for backend verification and CI contract checks.
  - Polling-only state transitions: adds complexity without UC requirement.

## Resolution Status

All technical-context unknowns and clarification-driven policy choices are resolved. No `NEEDS CLARIFICATION` items remain.
