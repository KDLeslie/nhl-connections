# Phase 0 Research: Explain Why a Connection Is Valid (UC-39)

## Decision 1: Live interface pattern
- **Decision**: Use an authoritative accepted-turn payload plus real-time explanation broadcast to active match participants, with historical explanation retrieved from stored accepted-match records.
- **Rationale**: This matches the project’s multiplayer architecture and supports the clarified requirement that all active participants see the same accepted explanation without recomputing it client-side.
- **Alternatives considered**:
  - History-only explanation display: does not satisfy the UC main success flow.
  - Frontend-generated explanation text from raw evidence: weakens trust and violates separation concerns.

## Decision 2: Explanation content baseline
- **Decision**: Every accepted explanation will identify the shared team, season, and game type used to justify the accepted connection whenever those fields are available.
- **Rationale**: This resolves the UC’s open issue about explanation detail with a concrete, testable rule that remains readable in a fast-paced match.
- **Alternatives considered**:
  - Team-only explanation: too little context for dispute resolution.
  - Unconstrained brief summary text: harder to test consistently and easier to interpret differently across clients.

## Decision 3: Primary explanation snapshot policy
- **Decision**: When a connection is accepted, store one primary explanation snapshot containing the displayed explanation context and reuse that snapshot for reconnect/resync and history review.
- **Rationale**: This directly satisfies the UC requirement that the explanation appears in both the turn result and match history without drift.
- **Alternatives considered**:
  - Recompute the explanation from evidence for every history read: risks later mismatch if evidence or formatting rules change.
  - Store only a supporting-record reference and regenerate text on demand: less stable and harder to validate against history consistency expectations.

## Decision 4: Additional supporting-record access model
- **Decision**: Keep one primary explanation in the default live result and expose additional supporting records through an explicit detail retrieval path visible to all active match participants.
- **Rationale**: This satisfies UC-39 extension 3a while keeping the default result compact and preserving shared dispute-resolution visibility during live play.
- **Alternatives considered**:
  - Show every supporting record in the default result: increases UI density and slows comprehension.
  - Restrict additional records to the submitting player: undermines shared transparency.

## Decision 5: Post-validation explanation failure behavior
- **Decision**: If a move is already accepted but explanation retrieval fails, keep the move accepted, emit a transparency warning, record an operational issue, and continue normal authoritative turn progression.
- **Rationale**: This matches UC-39 extension 3b and prevents explanation retrieval problems from corrupting match state.
- **Alternatives considered**:
  - Downgrade accepted moves to unresolved: contradicts the UC extension and destabilizes gameplay.
  - Suppress any warning and continue silently: fails the transparency requirement.

## Decision 6: Contract granularity
- **Decision**: Define one live accepted-explanation contract, one additional-supporting-record retrieval contract, and one history explanation retrieval contract.
- **Rationale**: These three interactions cover the UC main flow and review/fallback extensions without introducing unnecessary interfaces.
- **Alternatives considered**:
  - One oversized response containing live, history, and supporting-record data together: harder to evolve and test cleanly.
  - Real-time payloads only with no explicit history contract: underspecifies later review behavior.

## Decision 7: Performance measurement basis
- **Decision**: Measure the explanation-display target from authoritative acceptance finalization to explanation availability in the live accepted payload for accepted connections with supporting evidence available.
- **Rationale**: This isolates UC-39 explanation-display latency from earlier validation work and maps directly to SC-006.
- **Alternatives considered**:
  - Measure from original submission time: conflates UC-35 validation latency with UC-39 display latency.
  - Measure only frontend render completion locally: harder to verify consistently across environments.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
