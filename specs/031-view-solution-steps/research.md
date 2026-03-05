# Phase 0 Research: View Number of Steps in Solution (UC-31)

## Decision 1: Step count source of truth
- **Decision**: Compute step count from the stored completed solution path for the specific completed attempt, where one accepted teammate guess equals one step.
- **Rationale**: Aligns directly with UC-31/AT-31 semantics and prevents drift between displayed value and authoritative completion data.
- **Alternatives considered**:
  - Persist a separate mutable `stepCount` field only: risks stale or mismatched values.
  - Recompute from client-visible chain only: can diverge from authoritative server state.

## Decision 2: Post-completion read consistency
- **Decision**: Solution-details view is read-only and must not mutate completed-attempt state; repeated reads return identical step count for unchanged attempt data.
- **Rationale**: Satisfies AT-31-04 and protects trust in results review behavior.
- **Alternatives considered**:
  - Refresh/rewrite completion record on each read: unnecessary write path and mutation risk.
  - Permit view-triggered recalculation side effects: introduces nondeterminism in repeated views.

## Decision 3: Immediate availability performance target
- **Decision**: In normal operating conditions, display step count within 500 ms for valid completed attempts.
- **Rationale**: Comes from clarification decisions; keeps the result feeling immediate and testable.
- **Alternatives considered**:
  - 1 second target: acceptable but less strict than selected requirement.
  - No explicit target: weakens measurable validation.

## Decision 4: Temporary unavailability handling
- **Decision**: If completion data is not immediately readable, perform automatic bounded retry and then return either valid step count or explicit unavailable state.
- **Rationale**: Handles completion-write race conditions while preserving deterministic user feedback.
- **Alternatives considered**:
  - No retry: increases false-unavailable responses.
  - Indefinite wait: harms responsiveness and testability.

## Decision 5: Retry window bound
- **Decision**: Cap automatic retry window at 1 second from initial solution-details request.
- **Rationale**: Matches clarification outcome and prevents long ambiguous loading states.
- **Alternatives considered**:
  - 2+ second retry window: higher latency risk with limited user value gain.
  - Single immediate retry only: lower resilience to short-lived consistency lag.

## Decision 6: Interface pattern for solution details
- **Decision**: Expose a dedicated solution-details read interface for completed solo attempts that returns step count or unavailable reason with stable status semantics.
- **Rationale**: Creates explicit contract scope for AT-31 verification and separates post-completion result viewing from submission flow.
- **Alternatives considered**:
  - Piggyback on generic current-state endpoint only: can blur response semantics for unavailable states.
  - UI-only computed display: lacks backend contract guarantees.

## Decision 7: Authorization scope
- **Decision**: Restrict solution-details reads to the owner of the solo attempt under existing session rules; no admin override path in this feature.
- **Rationale**: Preserves privacy and aligns with constitutional access-control requirements without expanding scope.
- **Alternatives considered**:
  - Admin read access in this feature: out of scope and not required by UC-31.
  - Public read for completed attempts: privacy and integrity risk.

## Decision 8: Repeated unavailable-result consistency semantics (FR-015)
- **Decision**: For repeated requests under identical unchanged conditions, unavailable outcomes must remain semantically stable by returning the same unavailable reason classification and non-degrading guidance class.
- **Rationale**: Closes FR-015 congruence for unavailable paths and prevents contradictory user feedback during rapid repeated reads.
- **Alternatives considered**:
  - Only guarantee stable available step count: leaves unavailable-path ambiguity.
  - Allow unavailable-reason drift without condition change: creates nondeterministic UX and weakens testability.

## Decision 9: FR traceability completeness for current FR set
- **Decision**: Extend contract traceability annotations to explicitly include FR-014 and FR-015 mappings.
- **Rationale**: Keeps requirement-to-interface coverage complete and reviewer-verifiable for the current FR baseline.
- **Alternatives considered**:
  - Keep grouped traceability through FR-013: leaves known congruence gap.
  - Implicitly infer FR-014/FR-015 from behavior text: weaker traceability evidence.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
