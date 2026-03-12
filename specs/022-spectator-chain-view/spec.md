# Feature Specification: View Full Connection Chain as Spectator

**Feature Branch**: `022-spectator-chain-view`  
**Created**: 2026-03-12  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-22."

## Clarifications

### Session 2026-03-12

- Q: In restricted modes, when can spectators view the chain? → A: Spectators can view the chain only after the match is completed in restricted modes.
- Q: What chain entry detail level should spectators see? → A: Show player names by default and allow evidence details on demand.
- Q: What maximum chain display threshold should apply? → A: 50 entries.
- Q: Who can spectate matches? → A: Guests and registered users can spectate matches.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Spectator views the full chain (Priority: P1)

As a spectator, I want to view the complete ordered chain of named players during a live or completed match so I can understand how each move connects to the previous one.

**Why this priority**: This is the core value of spectator mode for this use case and directly aligns with UC-22 and AT-22.

**Independent Test**: Can be fully tested by joining a match as a spectator and verifying the chain view against the authoritative match state without requiring any other spectator features.

**Acceptance Scenarios**:

1. **Given** a spectator is connected to a match with an existing chain, **When** the spectator opens the chain view, **Then** the system shows the full chain in correct chronological order with the most recent entry highlighted.
2. **Given** the match continues and valid moves are committed, **When** the chain updates, **Then** the spectator sees new entries appended in real time without duplicates or missing entries.
3. **Given** the spectator joins mid-match and the initial chain snapshot is delayed, **When** the snapshot is retrieved, **Then** the chain appears only after a complete authoritative snapshot is available.
4. **Given** the chain is very long, **When** the spectator reviews earlier entries, **Then** older entries are accessible without breaking order or losing entries.
5. **Given** the match is in a restricted mode and is still live, **When** the spectator opens the chain view, **Then** the chain is hidden and the exact message "Chain view unavailable in this match." is shown until the match completes.
6. **Given** a server error prevents chain retrieval, **When** the spectator opens the chain view, **Then** the system shows a retryable error state that does not display any partial chain data.
7. **Given** the spectator experiences a network drop, **When** they reconnect, **Then** the chain resynchronizes to the authoritative state and displays the exact server snapshot before showing any incremental updates.
8. **Given** the spectator wants more context on a chain link, **When** they expand a chain entry, **Then** the evidence details for that link are shown on demand.
9. **Given** the chain contains only the starting player, **When** the spectator opens the chain view, **Then** the single entry is displayed as the full chain.
10. **Given** out-of-order updates are detected, **When** the spectator client cannot apply them in order, **Then** the client requests a full snapshot and replaces its local chain state.
11. **Given** snapshot retrieval fails repeatedly, **When** three consecutive retries fail, **Then** the system stops auto-retrying and keeps the chain hidden until the spectator initiates a manual retry.

---

### Edge Cases

- What happens when the chain contains only the starting player?
- How does the system handle a very long chain that exceeds typical display limits?
- What happens when the spectator toggles the chain view while a resync is in progress?
- How does the system behave if a chain update arrives out of order?
- What happens when the chain is restricted by match rules (privacy or competitive mode)?
- How does the system handle repeated failures to retrieve the chain snapshot?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow a spectator in an active or completed match to view the full chain of named players in chronological order.
- **FR-002**: System MUST visually distinguish the most recent chain entry in the spectator view.
- **FR-003**: System MUST update the spectator chain view in real time when valid moves are committed.
- **FR-004**: System MUST provide a loading state while awaiting an initial authoritative chain snapshot for mid-match joins.
- **FR-005**: System MUST ensure the spectator never sees a partial or inconsistent chain during initial load or resynchronization.
- **FR-006**: System MUST support access to earlier chain entries even when the chain is very long (for example, through expansion or pagination) while preserving order.
- **FR-006a**: System MUST use a 50-entry display threshold for collapsing or paginating the chain in spectator view while keeping the full chain accessible.
- **FR-007**: System MUST detect spectator desynchronization and request a full authoritative chain snapshot to recover.
- **FR-008**: System MUST hide or disable the chain view during live play when spectator chain visibility is restricted, and MUST allow chain viewing after the match completes with a clear unavailability message shown during the restriction window.
- **FR-008a**: The restricted-mode live-play message MUST be exactly: "Chain view unavailable in this match."
- **FR-009**: System MUST surface a clear error when chain retrieval fails and offer a safe fallback that avoids partial data.
- **FR-010**: Spectator interactions with the chain view MUST NOT affect match state or active players.
- **FR-011**: System MUST show player names by default and allow spectators to reveal per-link evidence details (team and season) on demand.
- **FR-012**: System MUST display a chain containing only the starting player when no additional entries exist.
- **FR-013**: System MUST ignore out-of-order chain updates and request a full snapshot if ordering cannot be re-established.
- **FR-014**: System MUST retry failed snapshot retrieval up to 3 times with a visible retry state, then remain in an error state without showing partial data until the spectator retries manually.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for spectator chain display, match-state synchronization, and spectator session handling.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/profile/leaderboards) and Neo4j (NHL graph + validation logic). Chain state for spectators is session-domain runtime data.
- **CR-003 (Security)**: Feature MUST define authentication requirements, RBAC role access (`admin`, `registered_user`, `guest_user`), and spectator permissions for chain visibility restrictions.
- **CR-003a (Spectator Access)**: Feature MUST allow both `guest_user` and `registered_user` roles to spectate matches, while still enforcing restricted-mode chain visibility rules.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative chain updates and resynchronization rules for spectators, including disconnect and recovery handling.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria aligned to AT-22 coverage.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-22.md`, `SCs/SC-22.md`, and `ATs/AT-22.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook entries for any changed spectator UI components.

### Key Entities *(include if feature involves data)*

- **Chain Entry**: A single ordered player name in the match chain, including its position and recency.
- **Chain Snapshot**: The authoritative ordered list of chain entries provided to spectators.
- **Chain Link Evidence**: The supporting team and season data for a specific chain connection, revealed on demand.
- **Spectator Permission Rule**: A match-level rule determining whether the chain is visible to spectators.
- **Spectator Chain View State**: The spectator UI state for chain display, including loading, error, and resynchronization states.

## Assumptions

- Spectators can join both live and completed matches.
- Chain visibility can be restricted by match configuration (for example, competitive or anti-cheat modes), in which case chain viewing becomes available only after match completion.
- Chain data is authoritative on the server and is delivered to spectators as snapshots and incremental updates.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95% of spectator sessions display a complete chain within 3 seconds of opening the chain view (excluding forced delay scenarios).
- **SC-002**: 95% of real-time chain updates appear to spectators within 1 second of a valid move being committed.
- **SC-003**: 99% of resynchronization attempts after a detected desync restore a correct chain without duplicates or missing entries.
- **SC-004**: 90% of spectators report that the chain view clearly communicates the current chain endpoint in usability testing.
- **SC-005**: 100% of restricted-visibility matches show the unavailability message and never reveal partial chain data.
