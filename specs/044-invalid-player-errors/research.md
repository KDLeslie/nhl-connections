# Phase 0 Research: Clear Invalid Submission Errors (UC-44)

## Decision 1: Multi-reason invalid feedback format
- **Decision**: When multiple validation failures apply to one submission, return each applicable failure as separate error messages in the same rejection.
- **Rationale**: Matches clarified requirement and avoids hiding actionable causes behind precedence logic.
- **Alternatives considered**:
  - Single highest-priority error only: faster to read but obscures additional actionable issues.
  - Combined single sentence with all causes: harder to parse and test deterministically.

## Decision 2: Turn timer behavior during invalid rejections
- **Decision**: Keep the active turn timer running during invalid-submission error handling.
- **Rationale**: Preserves server-authoritative turn integrity and prevents time-stalling exploits.
- **Alternatives considered**:
  - Pause/resume timer while errors show: introduces fairness and abuse risks.
  - Reset timer after invalid submission: rewards invalid attempts and breaks competitive balance.

## Decision 3: Powerup-blocked disclosure level
- **Decision**: Include blocking opponent display name and indicate that opponent active powerup caused the block.
- **Rationale**: Gives sufficient context for correction while avoiding deeper internal effect leakage.
- **Alternatives considered**:
  - Anonymous opponent mention only: lower clarity.
  - Full powerup internals: unnecessary detail for this use case.

## Decision 4: Temporary validation-unavailable retry policy
- **Decision**: Automatically retry validation for up to 30 seconds, then require explicit manual retry.
- **Rationale**: Balances resilience to transient dependency outages with bounded user wait time.
- **Alternatives considered**:
  - No auto-retry: lower resilience to short outages.
  - Indefinite auto-retry: poor user control and potentially stalled gameplay.

## Decision 5: Error message dismissal behavior
- **Decision**: Auto-dismiss invalid submission messages after 3 seconds if the player takes no action.
- **Rationale**: Aligns with clarified UX decision while maintaining fast gameplay flow.
- **Alternatives considered**:
  - Persistent messages until manual close/edit: clearer but can clutter repeated fast turns.
  - Longer auto-dismiss window (10s): increases UI noise in rapid turn cycles.

## Decision 6: Validation dependency failure handling
- **Decision**: Treat validation-source unavailability as a non-accepting outcome; do not progress turn state, and present retry guidance with bounded auto-retry behavior.
- **Rationale**: Maintains state integrity and avoids accepting unvalidated moves.
- **Alternatives considered**:
  - Optimistically accept during outage: violates authoritative validation constraints.
  - Hard-fail without guidance: poor user recoverability.

## Decision 7: Testing and contract coverage scope
- **Decision**: Require integration coverage for each UC-44 story and contract coverage for submission rejection payload semantics (including multi-message and retry timing fields).
- **Rationale**: Reduces regression risk for user-visible and synchronization-critical behavior.
- **Alternatives considered**:
  - Integration-only testing: misses interface stability guarantees.
  - Contract-only testing: insufficient behavioral validation of match-state integrity.

## Decision 8: Technical context completeness
- **Decision**: No unresolved `NEEDS CLARIFICATION` items remain for planning.
- **Rationale**: Clarification session fixed all high-impact ambiguous UX/behavior policies.
- **Alternatives considered**:
  - Defer unresolved UX policy values to implementation: would increase rework and acceptance mismatch risk.

## Decision 9: Overlapping rejection-message replacement semantics (FR-017)
- **Decision**: Treat messages produced by one rejected submission as a single "error message group"; if a later rejection occurs before dismissal, replace the entire prior group and restart a fresh 3-second dismissal timer for the new group.
- **Rationale**: Removes ambiguity between simultaneous visibility of old/new groups and preserves deterministic player feedback lifecycle.
- **Alternatives considered**:
  - Keep both groups visible concurrently: causes clutter and conflicting action guidance.
  - Append new messages to previous group without timer reset: blurs rejection boundaries.

## Decision 10: Normalization and guidance-selection policy (FR-018)
- **Decision**: Normalize leading/trailing spaces and case before validation; when still invalid, guidance must explicitly classify correction intent as either "correct spelling/input" or "choose different player".
- **Rationale**: Aligns requirement clarity with explicit policy state and avoids inconsistent corrective guidance interpretation.
- **Alternatives considered**:
  - No normalization policy: increases false-negative rejections.
  - Unstructured free-text guidance only: weaker contract-level verifiability.

## Decision 11: Exact retry-boundary interpretation (FR-019)
- **Decision**: Define retry policy boundary as inclusive through exactly 30.000 seconds from auto-retry start; manual retry requirement begins immediately after (`elapsedMs > 30000`).
- **Rationale**: Eliminates boundary ambiguity and produces deterministic acceptance criteria and contract semantics.
- **Alternatives considered**:
  - Exclusive-at-30.000 boundary: creates off-by-one interpretation risk.
  - Coarse seconds-only semantics: insufficient precision for deterministic validation.

## Decision 12: Operational signal outputs (FR-020)
- **Decision**: Model and expose required operational outputs as first-class signals: rejection reason category, timer-integrity outcome, and retry terminal outcome.
- **Rationale**: Ensures observability is a contractual feature requirement rather than implicit implementation detail.
- **Alternatives considered**:
  - Internal logs only: not verifiable at interface level.
  - Aggregated metrics only: loses per-submission policy conformance evidence.
