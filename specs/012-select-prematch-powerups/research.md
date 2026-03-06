# Phase 0 Research: Select Powerups Before a Match (UC-12)

## Decision 1: Loadout persistence scope
- **Decision**: Keep powerup loadouts scoped to a single upcoming match rather than storing or reusing a profile-level default.
- **Rationale**: UC-12 is explicitly about pre-match planning for one match, and match-scoped persistence keeps the no-confirmed-loadout default and last-confirmed-wins behavior deterministic.
- **Alternatives considered**:
  - Reuse most recent confirmed loadout automatically: conflicts with clarified no-loadout default.
  - Maintain a profile-level default loadout: adds cross-match persistence outside UC-12 scope.

## Decision 2: Empty confirmed loadouts
- **Decision**: Allow the player to intentionally confirm an empty loadout as a valid outcome.
- **Rationale**: This distinguishes deliberate opt-out behavior from a missing or failed save and keeps validation rules simple.
- **Alternatives considered**:
  - Require at least one selected powerup: forces unwanted selection and conflicts with clarified player choice.
  - Allow empty loadouts only in some modes: adds conditional UX complexity not required by the spec.

## Decision 3: Match-start behavior without a confirmed loadout
- **Decision**: If the setup window ends without any confirmed loadout, the participant starts the match with no powerups assigned.
- **Rationale**: This is the clarified default and prevents accidental or inferred powerup assignment.
- **Alternatives considered**:
  - Auto-assign a system default: introduces invisible strategic behavior.
  - Reuse a previous match's loadout: violates match-scoped planning semantics.
  - Block match start until selection: adds friction outside the clarified requirement.

## Decision 4: Replacement semantics for multiple saves
- **Decision**: Players may reopen and resave the loadout while the setup window is open, and the most recent successful confirmation is the only loadout that carries into the match.
- **Rationale**: Supports last-minute strategy adjustments while preserving one authoritative active loadout.
- **Alternatives considered**:
  - First confirmation locks the loadout: reduces useful pre-match flexibility.
  - Keep multiple saved loadouts side-by-side: creates ambiguity at match start.

## Decision 5: Failed replacement-save behavior
- **Decision**: If a player already has a confirmed loadout and a later replacement save fails, the previously confirmed loadout remains the active loadout until another save succeeds or the match starts.
- **Rationale**: Aligns with the rule that unsaved or partial loadouts must never become active while preserving already confirmed state.
- **Alternatives considered**:
  - Clear the previous confirmed loadout on failed replacement: penalizes transient failures.
  - Mark both old and new loadouts as active candidates: violates authoritative state rules.

## Decision 6: Mode-ineligible powerup visibility and validation
- **Decision**: Keep mode-ineligible powerups visible in the selection view, mark them unavailable, block normal selection, and still revalidate all submitted choices at confirmation time.
- **Rationale**: Players keep strategic visibility over the catalog, while confirmation-time validation covers stale eligibility changes or preset-injected invalid selections.
- **Alternatives considered**:
  - Hide ineligible powerups entirely: obscures why options are missing.
  - Allow normal selection and reject only at confirmation: creates avoidable invalid interactions.

## Decision 7: Save-failure recovery policy
- **Decision**: On transient save failure, perform one automatic retry; if that still fails and the setup window remains open, return manual-retry-required state and let the player retry using the same save action.
- **Rationale**: Balances resilience for brief failures with deterministic control and bounded request lifecycle.
- **Alternatives considered**:
  - Manual retry only: adds avoidable friction for brief failures.
  - Unlimited automatic retries: hides state and weakens determinism.
  - Automatic retry only: gives no player recovery path if the second attempt also fails.

## Decision 8: Setup-window boundary semantics
- **Decision**: Treat the setup window as open only until the match setup service transitions the participant into locked match-start preparation; after that boundary, selection, replacement, save, and manual retry are all rejected.
- **Rationale**: Resolves the main remaining timing ambiguity so replacement and retry behavior have a deterministic cutoff.
- **Alternatives considered**:
  - Leave setup-window timing implicit: weakens reviewability and contract precision.
  - Allow late saves during match-start transition: risks contradictory live-state assignment.

## Decision 9: Interface pattern for this feature
- **Decision**: Use a REST-style `GET` endpoint for pre-match powerup selection state and a `PUT` endpoint for save/replace behavior, with the same `PUT` operation serving manual retry submissions.
- **Rationale**: Matches existing web-service patterns in the repository and naturally models loadout replacement semantics.
- **Alternatives considered**:
  - UI-only behavior with no contract semantics: insufficient for contract tests and CI traceability.
  - Separate manual-retry endpoint: duplicates save semantics without added user value.

## Resolution Status

All technical-context unknowns and clarification-derived policy choices are resolved. No `NEEDS CLARIFICATION` items remain.
