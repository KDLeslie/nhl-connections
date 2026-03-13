# Feature Specification: View Chain History

**Feature Branch**: `009-view-chain-history`  
**Created**: 2026-03-11  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-09."

## Clarifications

### Session 2026-03-11

- Q: Maximum chain display threshold? -> A: 50 entries.
- Q: Who can view the chain history during a match? -> A: All match participants, including spectators.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Chain of Previously Named Players (Priority: P1)

A player wants to view the ordered history of named players during a match so they can reason about valid next connections without leaving gameplay.

**Why this priority**: The chain history directly informs turn decisions and is consulted frequently during active play.

**Independent Test**: Can be fully tested by opening the chain panel during a live match, verifying ordered entries, live updates after a move, long-chain behavior, resync, and optional validation detail display.

**Acceptance Scenarios**:

1. **Given** an active match with a known chain order, **When** a player opens the chain panel, **Then** the full chain is shown in chronological order from first to most recent, and the most recent entry shows a `Newest` badge plus an accent highlight style not used by older entries.
2. **Given** a valid move is committed, **When** the server updates the authoritative chain, **Then** all clients show the new entry appended exactly once without a manual refresh.
3. **Given** a long chain, **When** the player scrolls or expands older entries, **Then** the chain remains ordered and usable with the newest entry still identifiable.
4. **Given** the client detects a chain mismatch, **When** it requests a snapshot, **Then** the local chain is replaced to match the authoritative server state with no stale entries.
5. **Given** validation context is available for a link, **When** the player requests details for that link, **Then** the system shows supporting evidence without altering the chain.
6. **Given** the chain panel is open during active gameplay, **When** another player completes a move, **Then** the chain updates without interrupting the match UI.

### Edge Cases

- Chain state is temporarily unavailable; show an error and provide a retry option, then attempt resync.
- Chain grows beyond the display threshold; older entries are collapsed/paginated without breaking order.
- Client receives out-of-order updates; only the latest authoritative chain snapshot is shown.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display the chain in correct chronological order from the first entry to the most recent.
- **FR-002**: System MUST visually distinguish the most recent chain entry by showing a `Newest` text badge and an accent highlight style (background or border) that is not used by older entries; when a new move is appended, both cues MUST move to the new last entry and be removed from the previous last entry in the same update.
- **FR-003**: System MUST update the chain in real time for all clients when a valid move is committed.
- **FR-004**: System MUST support long chains by collapsing or paginating older entries beyond a defined threshold of 50 entries while preserving order.
- **FR-005**: System MUST detect chain mismatch and replace local state with an authoritative server snapshot.
- **FR-006**: System MUST provide optional validation detail display per link when such data is available, and show a clear “details unavailable” message when it is not.
- **FR-007**: System MUST allow players to view the chain without interrupting active gameplay or blocking turn interactions.
- **FR-008**: System MUST show an error and retry option if chain history cannot be retrieved or resync fails.
- **FR-009**: System MUST display the submitting player for each chain entry when submitter metadata is available.
- **FR-010**: System MUST allow all match participants, including spectators, to view chain history in read-only mode.

### Acceptance Criteria Mapping

- **FR-001**: AT-09-01
- **FR-002**: AT-09-01
- **FR-003**: AT-09-02, AT-09-07
- **FR-004**: AT-09-03, AT-09-04
- **FR-005**: AT-09-05
- **FR-006**: AT-09-06
- **FR-007**: AT-09-07
- **FR-008**: AT-09-05
- **FR-009**: AT-09-01
- **FR-010**: AT-09-07

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for chain panel UI, realtime updates, and resync handling.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic). Chain history and display state are session-domain runtime data; validation detail evidence is sourced from Neo4j-backed validation results.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC role access (`admin`, `registered_user`, `guest_user`), including spectator access rules for viewing chain history.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative chain state, realtime updates, and resync handling on mismatch.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests for ordered display, realtime updates, long-chain behavior, resync, validation detail display, and gameplay continuity; CI must block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-09.md`, `SCs/SC-09.md`, and acceptance tests in `ATs/AT-09.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for user-facing chain panel messaging and Storybook coverage for any updated chain UI components.

### Key Entities *(include if feature involves data)*

- **ChainEntry**: A single named player in the chain, including order index, player identity, submitter (if available), and optional validation detail pointer.
- **ChainState**: Ordered list of ChainEntry items representing the authoritative chain for the match.
- **ValidationDetail**: Optional evidence metadata for a chain link (e.g., team/season overlap) displayed on request.

## Assumptions

- A server-authoritative chain snapshot is available for resync.
- The display threshold for collapsing/pagination is 50 entries unless configured otherwise.
- Validation detail data is available only when the backend exposes it; otherwise a “details unavailable” message is shown.

## Dependencies

- Realtime update channel for chain state changes.
- Chain snapshot endpoint or equivalent resync mechanism.
- Validation detail source derived from teammate validation results.

## Out of Scope

- Changing validation rules that determine chain legality.
- Persisting chain history beyond the active match session.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 99% of chain updates appear to connected clients within 1 second of a server-confirmed move.
- **SC-002**: 95% of resync requests restore a correct chain within 2 seconds of detection.
- **SC-003**: 100% of long-chain views (50+ entries) maintain correct order without missing or duplicated entries in test runs.
- **SC-004**: 0 gameplay interruptions caused by opening the chain panel in test runs.
