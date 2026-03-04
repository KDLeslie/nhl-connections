# Phase 0 Research: Connect Two Random NHL Players in Single-Player Practice (UC-30)

## Decision 1: Attempt retention policy
- **Decision**: Keep single-player practice attempts session-only; do not persist completion/abandonment history past session end.
- **Rationale**: Matches UC-30 scope (practice gameplay), reduces privacy/storage overhead, and avoids introducing persistence requirements outside current feature value.
- **Alternatives considered**:
  - Persist all attempts: adds storage/lifecycle scope not required for UC-30.
  - Persist completed only: still expands scope with little immediate user value.

## Decision 2: Shortest-path reveal timing
- **Decision**: Reveal known shortest-path length only after successful completion.
- **Rationale**: Preserves puzzle integrity during active play and resolves UC-30 open issue deterministically.
- **Alternatives considered**:
  - Reveal at start: reduces challenge quality.
  - Optional mid-attempt hint: adds additional UX/contract surface not required by UC-30.

## Decision 3: Repeat-submission policy
- **Decision**: Reject submissions that repeat any player already in the current attempt chain.
- **Rationale**: Prevents loops, keeps step count meaningful, and simplifies validation semantics.
- **Alternatives considered**:
  - Allow repeats: permits trivial loops and ambiguous progress.
  - Allow capped repeats: introduces unnecessary rule complexity.

## Decision 4: Generation failure retry strategy
- **Decision**: On startup pair-generation failure, auto-retry up to 3 times, then present stable failure state with manual `Try Again`.
- **Rationale**: Balances resilience and user control while preventing infinite retry loops.
- **Alternatives considered**:
  - Unlimited retries: risks unbounded waiting and degraded UX.
  - Manual retry only: less resilient to transient failures.

## Decision 5: Startup timeout behavior
- **Decision**: If startup generation/validation exceeds 15 seconds, fail startup gracefully and present retry flow.
- **Rationale**: Enforces deterministic no-hang behavior aligned with SC-006 and user expectations.
- **Alternatives considered**:
  - No timeout: can hang indefinitely.
  - 5-second timeout: risks false failures under normal transient load.

## Decision 6: Validation authority model
- **Decision**: Submission acceptance/rejection remains server-authoritative; clients only display resulting state.
- **Rationale**: Ensures consistent chain progression and prevents client-side divergence in validation outcomes.
- **Alternatives considered**:
  - Client-prevalidated optimistic progression: inconsistent with authoritative gameplay integrity and harder to audit.

## Decision 7: FR-008a structured rejection payload model
- **Decision**: Every rejection outcome uses required structured fields: `reasonCategory`, `nextStep`, and `progressUnchanged=true`, alongside human-readable message text.
- **Rationale**: Converts rejection-message quality from qualitative wording into enforceable data constraints and removes ambiguity in UI guidance behavior.
- **Alternatives considered**:
  - Generic free-text rejection message only: not objectively verifiable against FR-008a.
  - Optional structured fields: inconsistent client handling risk.

## Decision 8: FR-018 startup congruence
- **Decision**: Startup success response includes `currentPlayer` explicitly (initialized to Start Player), in addition to Start/End/chain/step count fields.
- **Rationale**: Removes attempt-initialization ambiguity and keeps startup response aligned with required in-progress display field set.
- **Alternatives considered**:
  - Derive `currentPlayer` implicitly from chain: adds unnecessary interpretation risk.

## Decision 9: FR traceability completeness
- **Decision**: Contract traceability annotations explicitly map FR-018, FR-019, and FR-020 to specific interface sections.
- **Rationale**: Ensures complete FR coverage evidence and reduces reviewer uncertainty about requirement-to-interface congruence.
- **Alternatives considered**:
  - Keep grouped traceability ranges only through FR-017: leaves documented congruence gaps for current FR set.

## Resolution Status

All Technical Context unknowns and feature-scope clarifications are resolved. No `NEEDS CLARIFICATION` items remain.
