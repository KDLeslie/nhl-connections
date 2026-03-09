# Phase 0 Research: Display Connection Metadata (UC-36)

## Decision 1: Live interface pattern
- **Decision**: Use an authoritative accepted-turn payload plus real-time metadata broadcast to active match participants, with history metadata retrieved from stored match records.
- **Rationale**: This matches the project’s multiplayer architecture and supports the clarified requirement that all active participants see the same accepted-connection explanation.
- **Alternatives considered**:
  - History-only metadata display: does not satisfy the UC main success flow.
  - Frontend-computed metadata rendering from raw evidence: weakens trust and violates separation concerns.

## Decision 2: Primary metadata snapshot policy
- **Decision**: When a connection is accepted, store one primary metadata snapshot containing the displayed team, season, and game type, and reuse that snapshot for reconnect/resync and history review.
- **Rationale**: This directly satisfies UC-36 step 5 and extension 4a by ensuring the historical display matches the live accepted result.
- **Alternatives considered**:
  - Recompute metadata from evidence on every history view: risks drift if source data changes later.
  - Store only a reference to evidence and rebuild the presentation ad hoc: less stable and harder to validate against AT-36-04.

## Decision 3: Alternate valid-context presentation
- **Decision**: Keep one primary context in the default accepted-turn view and expose additional valid contexts through an explicit detail-view retrieval path for the same accepted connection.
- **Rationale**: This is the clearest way to satisfy UC-36 extension 3a while keeping the default turn result concise.
- **Alternatives considered**:
  - Show every valid context in the default result: increases UI density and conflicts with the UC’s primary-record wording.
  - Hide alternate contexts completely: does not satisfy the transparency requirement.

## Decision 4: Incomplete metadata behavior
- **Decision**: Accepted connections remain valid when metadata is incomplete, but the system raises a review flag, shows a transparency notice, and leaves missing fields explicitly unresolved rather than guessed.
- **Rationale**: This matches UC-36 extension 3b and AT-36-03, preserving honesty without overturning an otherwise valid connection.
- **Alternatives considered**:
  - Reject accepted connections with incomplete metadata: contradicts the UC extension.
  - Fill missing fields from inference or nearest record: violates the no-fabrication requirement.

## Decision 5: Audience and access scope
- **Decision**: Live accepted metadata is visible to all active match participants, while detailed historical and alternate-context views remain limited to authorized match participants and approved `admin` review paths.
- **Rationale**: This aligns the clarification outcome with existing multiplayer visibility and preserves RBAC boundaries for deeper review surfaces.
- **Alternatives considered**:
  - Show live metadata only to the submitting player: weaker shared understanding in competitive play.
  - Open history metadata to any authenticated user: exceeds match-scoped visibility needs.

## Decision 6: Contract granularity
- **Decision**: Define one live accepted-result contract, one additional-context retrieval contract, and one history-entry metadata retrieval contract.
- **Rationale**: These three interactions cover the UC main flow and both user-initiated review extensions without inventing extra interfaces.
- **Alternatives considered**:
  - Put all metadata behavior behind a single oversized response: harder to test and evolve cleanly.
  - Use only real-time payloads with no explicit history contract: underspecifies the review flow.

## Decision 7: Performance measurement basis
- **Decision**: Measure the display-performance target from authoritative acceptance finalization to metadata availability in the live client payload for accepted connections with complete metadata.
- **Rationale**: This produces a clear cross-layer metric that matches SC-005 and isolates display timing from the earlier connection-validation phase.
- **Alternatives considered**:
  - Measure from original submission time: conflates UC-35 validation latency with UC-36 display latency.
  - Measure only frontend render completion locally: harder to verify consistently across environments.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
