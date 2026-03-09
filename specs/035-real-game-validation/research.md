# Phase 0 Research: Validate Real NHL Connections (UC-35)

## Decision 1: Qualifying teammate overlap basis
- **Decision**: A submitted connection is valid only when both players appeared in the same regular season or playoff NHL game for the same team.
- **Rationale**: This directly resolves the UC-35 open issue with the strictest interpretation consistent with "real NHL games" and prevents roster-only or organizational-only false positives.
- **Alternatives considered**:
  - Same roster in the same season without shared game appearance: too permissive for evidence-backed gameplay.
  - Any professional or affiliate-team overlap: expands beyond UC-35 scope and weakens trust.

## Decision 2: Validation source ownership and lookup pattern
- **Decision**: Validation retrieves candidate teammate evidence from backend-owned NHL graph/evidence services and verifies that evidence against authoritative NHL game participation records before accepting the move.
- **Rationale**: Preserves MVC separation and constitutional data boundaries while making the UC’s retrieve-and-check sequence explicit and auditable.
- **Alternatives considered**:
  - Frontend-assisted evidence lookup: violates trust and boundary constraints.
  - Accept based on graph adjacency alone without game-record verification: does not satisfy UC-35’s real-game validation requirement.

## Decision 3: Ambiguous player handling policy
- **Decision**: Ambiguous submitted names are resolved to one canonical player identity before final validation; if one safe resolution cannot be produced, the submission is blocked rather than guessed.
- **Rationale**: Prevents incorrect acceptance or rejection caused by duplicate or conflicting player names and aligns with UC-35 extension 2a and AT-35-03.
- **Alternatives considered**:
  - Best-effort auto-pick of the most likely player: unacceptable correctness risk.
  - Reject all ambiguous names immediately: unnecessarily harsh when safe canonical resolution is possible.

## Decision 4: Temporary evidence-source outage behavior
- **Decision**: If NHL validation evidence cannot be accessed during evaluation, the submission fails closed as temporarily unavailable, authoritative match state remains unchanged, and the player may retry after recovery.
- **Rationale**: Protects real-time gameplay integrity by never accepting unverified moves while preserving stable match flow.
- **Alternatives considered**:
  - Fail open and accept based on cached or inferred evidence: violates trust and fairness.
  - Treat outage as permanent invalid connection: conflates system failure with player error.

## Decision 5: Evidence reference auditability
- **Decision**: Every accepted submission records an evidence reference that identifies the validation basis used for the acceptance decision and can support later explanation or audit review.
- **Rationale**: Required by the UC main flow and AT-35-01, and necessary for dispute resolution in competitive gameplay.
- **Alternatives considered**:
  - Record acceptance only with no evidence reference: weakens auditability.
  - Store full evidence payload as the primary contract output: larger surface than UC-35 requires.

## Decision 6: Interface pattern for active-match validation
- **Decision**: Use a submission request plus authoritative real-time validation-result event so the feature matches the multiplayer architecture used elsewhere in gameplay flows.
- **Rationale**: Fits the server-authoritative real-time model in the constitution and keeps clients synchronized on validation outcomes.
- **Alternatives considered**:
  - Synchronous request/response only with no real-time event: weaker multiplayer state alignment.
  - Real-time-only interface with no request contract: harder to test and less explicit for client/server behavior.

## Decision 7: Performance measurement basis
- **Decision**: Measure SC-006 from authoritative submission receipt to final accepted or rejected validation outcome for attempts where evidence access is available.
- **Rationale**: Produces a repeatable cross-layer latency measure consistent with the spec’s "normal operation" scope.
- **Alternatives considered**:
  - Client-only timing: harder to audit consistently.
  - Include outage scenarios in latency target: would distort normal-operation validation.

## Resolution Status

All Technical Context unknowns are resolved. No `NEEDS CLARIFICATION` items remain.
