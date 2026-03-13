# Feature Specification: Turn Timeout Loss

**Feature Branch**: `010-turn-timeout-loss`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-10."

## Clarifications

### Session 2026-03-11

- Q: Timeout rule when timer expires? -> A: Eliminate timed-out player and continue; end match only if winner remains.
- Q: Disconnect grace period policy? -> A: No grace period; timer continues normally.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Lose on Turn Timeout (Priority: P1)

A player needs the match to end their participation (or end the match) when their turn timer reaches zero without a valid move, so outcomes are decisive and fair.

**Why this priority**: Timeout resolution determines core match outcomes and prevents stalled games.

**Independent Test**: Can be fully tested by running a match, letting the timer expire, validating timeout loss, and verifying broadcast, state updates, and idempotent handling under race conditions.

**Acceptance Scenarios**:

1. **Given** an active match with an active turn timer, **When** the timer reaches zero without a valid move, **Then** the system marks the active player as a timeout loser, records the reason and timestamp, and broadcasts the result.
2. **Given** a valid move arrives before the server timer expiry, **When** the server compares timestamps, **Then** the move is accepted and no timeout loss is applied.
3. **Given** a valid move arrives after the server timer expiry, **When** the server compares timestamps, **Then** the move is rejected and timeout loss is applied exactly once.
4. **Given** a client timer differs from the server timer, **When** server expiry occurs, **Then** the server applies timeout based on authoritative time and clients resync to the authoritative outcome.
5. **Given** the active player disconnects during their turn, **When** the server timer reaches zero, **Then** timeout loss is applied and the result is broadcast without pausing the timer.
6. **Given** only one player remains after a timeout elimination, **When** the system updates match state, **Then** the match ends and the winner is declared to all participants.
7. **Given** duplicate timeout events occur due to race conditions, **When** resolution runs, **Then** the timeout loss is applied exactly once and no duplicate eliminations occur.

### Edge Cases

- Timeout resolution races with a near-deadline submission; server timestamp determines the single authoritative outcome.
- Client timers drift; server timer remains authoritative and clients resync after timeout.
- Timeout result broadcast fails to a client; client receives updated authoritative match state on next sync.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST start and track an authoritative turn timer on the server for the active player.
- **FR-002**: System MUST apply timeout loss when the authoritative timer reaches zero before a valid move is committed.
- **FR-003**: System MUST compare server timestamps for near-deadline submissions and accept only those received before expiry.
- **FR-004**: System MUST reject submissions received after expiry and apply timeout loss exactly once.
- **FR-005**: System MUST broadcast timeout result to all participants, including player, reason, and timestamp.
-- **FR-006**: System MUST update match state after timeout per elimination rules: remove timed-out player and advance turn, or end match when a winner is determined.
- **FR-007**: System MUST treat the server timer as source of truth and resync clients that show divergent timer state.
-- **FR-008**: System MUST continue the timer during active-player disconnects with no grace period and apply timeout normally.
- **FR-009**: System MUST prevent further submissions from a timed-out player after timeout resolution.
- **FR-010**: System MUST ensure timeout resolution is idempotent under duplicate events or race conditions using a server-side dedupe key (matchId + turnId + expiry timestamp).

### Acceptance Criteria Mapping

- **FR-001**: AT-10-01
- **FR-002**: AT-10-01
- **FR-003**: AT-10-02
- **FR-004**: AT-10-03
- **FR-005**: AT-10-01
- **FR-006**: AT-10-01, AT-10-06
- **FR-007**: AT-10-04
- **FR-008**: AT-10-05
- **FR-009**: AT-10-01, AT-10-05
- **FR-010**: AT-10-07

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for timer display, timeout result broadcast, and match state updates.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic). Timeout state and timer events are session-domain runtime data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC role access (`admin`, `registered_user`, `guest_user`) for timeout results and match-state visibility.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative timer and deterministic timeout resolution with resync handling.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests for timeout loss, timestamp boundary, resync, disconnect, and idempotent resolution; CI must block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-10.md`, `SCs/SC-10.md`, and acceptance tests in `ATs/AT-10.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for timeout-related user messaging and Storybook coverage for any updated frontend timer/result components.

### Key Entities *(include if feature involves data)*

- **TurnTimer**: Authoritative timer state for the active player (remaining time, expiry timestamp).
- **TimeoutResult**: Outcome record for timeout loss (player, reason, timestamp, match outcome).
- **ParticipantStatus**: Player state in match (active, eliminated, spectator).
- **MatchState**: Current match status and turn order after timeout resolution.

## Assumptions

- Turn timer duration is defined elsewhere and remains unchanged by this feature.
- Timeout rules follow elimination model (remove timed-out player, advance turn) and end match when a single winner remains.
- Default policy is no disconnect grace period; timer continues during disconnect.
- A stable turn identifier (turnId) is available to form the timeout idempotency key.

## Dependencies

- Server-authoritative timer service.
- Match state service for elimination and end-of-match updates.
- Realtime broadcast channel for timeout results.

## Out of Scope

- Changing turn duration configuration.
- Modifying matchmaking or ranking rules.
- Defining new scoring systems.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 99% of timeout results are broadcast to all participants within 1 second of server expiry.
- **SC-002**: 99% of near-deadline submissions are resolved consistently across clients with server-timestamp authority.
- **SC-003**: 100% of timeout resolutions are idempotent (no duplicate eliminations) in race-condition test runs.
- **SC-004**: 95% of clients resync to authoritative timeout state within 2 seconds of mismatch detection.
