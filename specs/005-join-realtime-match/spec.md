# Feature Specification: Join Real-Time Multiplayer Match

**Feature Branch**: `005-join-realtime-match`  
**Created**: 2026-03-10  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-05."

## Clarifications

### Session 2026-03-10

- Q: What timeout should define “no suitable match found” for Random Match? → A: 60 seconds

### Session 2026-03-12

- Q: What private-lobby code format must join validation enforce? → A: Codes must be at least 8 characters and use only letters and digits; lowercase and uppercase inputs are treated equivalently.
- Q: How fresh must the join-time synchronized state be? → A: The initial synchronized state must be server-authoritative at placement time and no more than 2 seconds stale.
- Q: When is late-join eligibility evaluated for in-progress matches? → A: Eligibility is evaluated at the final server placement decision; if a match becomes in-progress before slot assignment and late join is disabled, the join is rejected.
- Q: What is the required behavior when matchmaking/session/identity dependencies are unavailable? → A: The system returns a retryable dependency-unavailable outcome within 3 seconds and does not assign a slot.
- Q: How do guest and registered join behaviors differ? → A: Join permissions, limits, and rejection outcomes are the same; only session-type labeling and optional profile enrichment differ.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Join A Live Match (Priority: P1)

A player wants to join a live multiplayer session, either by matchmaking into a random game or by entering a private lobby code, and reach a ready-to-play state with the current match state visible.

**Why this priority**: Joining a match is the core entry point for multiplayer gameplay and is required for any live session to begin.

**Independent Test**: Can be fully tested by attempting to join a match via random matchmaking or a private lobby and verifying the player reaches a live session with synchronized state.

**Acceptance Scenarios**:

1. **Given** the player is on the main menu and a suitable random match is available, **When** the player selects Join Match and chooses Random Match, **Then** the player is placed into a live match, assigned a single player slot, and sees synchronized match state and session type (guest or registered).
2. **Given** the player has a valid private lobby code and the lobby has capacity, **When** the player enters the code and submits, **Then** the player joins that lobby, receives a single player slot, and sees the lobby match state and session type (guest or registered).
3. **Given** the player enters an invalid or expired lobby code, **When** the join request is submitted, **Then** the system rejects the request, shows a clear invalid-code message, and returns the player to code entry.
4. **Given** the target lobby or match is at capacity, **When** the player attempts to join, **Then** the system rejects the join, shows a clear full-lobby message, and offers alternatives to join another match or return to menu.
5. **Given** the player starts a join flow and a real-time connection cannot be established, **When** the connection attempt fails, **Then** the player remains outside any match, sees a reasoned connection error message, and can retry.
6. **Given** the player selects Random Match and no suitable match is found within 60 seconds, **When** the search times out, **Then** the system informs the player and offers actions to keep searching, change parameters, or create a new lobby.
7. **Given** the player attempts to join an in-progress match where late join is disallowed, **When** the system validates the join, **Then** the join is rejected with a reasoned message and alternatives are presented.

### Edge Cases

- Duplicate join submissions before the first request completes result in a single player slot assignment and a single session placement.
- A lobby becomes full between validation and placement, and the player receives the full-lobby outcome with alternatives.
- The player retries after a connection failure and successfully joins without duplicate state or slot assignment.
- A match transitions from forming to active after join submission but before placement; late-join enforcement uses placement-time state.
- A join is accepted but synchronized state arrives older than the freshness limit; the join attempt is treated as failed with a retry path and no duplicate slot assignment.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow a player to initiate Join Match from the main menu and select a match type (Random Match or Private Lobby).
- **FR-002**: System MUST validate private lobby codes for format, existence, expiration status, and capacity before placing a player.
- **FR-002a**: A valid private lobby code format MUST be at least 8 alphanumeric characters, with case-insensitive matching.
- **FR-003**: System MUST support joining as a guest or as a logged-in player and communicate the chosen session type to the player.
- **FR-003a**: Guest and logged-in players MUST have the same join permissions, join limits, and rejection outcomes for Random Match and Private Lobby flows; only session-type labeling and optional account-profile enrichment may differ.
- **FR-004**: System MUST assign exactly one player slot per successful join request.
- **FR-005**: System MUST synchronize the current match state to the player upon successful placement, including participants, rules, timer settings, and chain progress.
- **FR-005a**: The synchronized state in FR-005 MUST represent server-authoritative placement-time state and MUST be delivered no more than 2 seconds stale.
- **FR-006**: System MUST indicate whether the match is still forming, already active, or temporarily paused after the player joins.
- **FR-007**: System MUST reject invalid or expired lobby codes with an error message that states the reason and provides a retry action.
- **FR-008**: System MUST reject join requests when the target lobby or match is full with a message that states the reason and provides alternatives (join another match or return to menu).
- **FR-009**: System MUST surface a connection error that states the reason and provides a retry action when real-time connection setup fails.
- **FR-010**: System MUST treat no suitable match found after 60 seconds of Random Match search as a timeout and offer next-step options (keep searching, change parameters, or create a new lobby).
- **FR-011**: System MUST reject late-join attempts for in-progress matches that disallow late join with a message that states the reason and provides alternatives (join different match or return to menu).
- **FR-011a**: Late-join eligibility MUST be evaluated at final placement-time state; if a target match becomes in-progress before slot assignment and disallows late join, the request MUST be rejected.
- **FR-012**: System MUST prevent duplicate join placement and duplicate slot assignment for the same player session.
- **FR-013**: If required join dependencies (matchmaking, session placement, or logged-in identity validation) are unavailable, the system MUST return a retryable dependency-unavailable outcome within 3 seconds and MUST NOT assign a player slot.
- **FR-014**: For Random Match joins, matchmaking MUST return either placement or timeout by the 60-second limit and MUST NOT return a success placement after timeout is surfaced.
- **FR-015**: Session placement MUST be authoritative for final capacity and late-join checks immediately before slot assignment.

### Acceptance Criteria Mapping

- **FR-001**: AT-05-01, AT-05-02
- **FR-002**: AT-05-02, AT-05-03, AT-05-04, AT-05-05
- **FR-002a**: AT-05-02, AT-05-03, AT-05-04
- **FR-003**: AT-05-01, AT-05-02
- **FR-003a**: AT-05-01, AT-05-02
- **FR-004**: AT-05-01, AT-05-02, AT-05-07
- **FR-005**: AT-05-01, AT-05-02, AT-05-07, AT-05-09
- **FR-005a**: AT-05-01, AT-05-02, AT-05-07, AT-05-09
- **FR-006**: AT-05-01, AT-05-09
- **FR-007**: AT-05-03, AT-05-04
- **FR-008**: AT-05-05
- **FR-009**: AT-05-06, AT-05-07
- **FR-010**: AT-05-08, AT-05-09
- **FR-011**: AT-05-10
- **FR-011a**: AT-05-10
- **FR-012**: AT-05-01, AT-05-02, AT-05-07
- **FR-013**: AT-05-06, AT-05-08
- **FR-014**: AT-05-08, AT-05-09
- **FR-015**: AT-05-05, AT-05-10

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for join flow, matchmaking, and session placement.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/profile/leaderboards) and Neo4j (NHL graph + validation logic). Session-domain join state, lobby capacity, and match placement are runtime data owned by session services.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC access. `guest_user` and `registered_user` can join matches; `admin` access follows the same join rules. Session credentials MUST be validated for join requests.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative placement, single-slot assignment, late-join enforcement, and retry handling after connection failures.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests to cover main join flows, invalid code, full lobby, connection failure, matchmaking timeout, and late-join rejection. CI must run required tests and block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-05.md`, `SCs/SC-05.md`, and acceptance tests in `ATs/AT-05.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates needed for UI copy on join errors, user-facing flow descriptions, and Storybook coverage if join-related UI components change.

## Assumptions

- Matchmaking rules (skill, region, party size) are defined elsewhere and are configurable for Random Match.
- Late-join policy is configured per match and enforced consistently.
- Guest and logged-in sessions are both supported for join flows with equivalent join permissions and limits.

## Dependencies

- Matchmaking service is a required dependency for Random Match and must satisfy FR-010 and FR-014 timing constraints.
- Session placement service is a required dependency for all successful joins and must satisfy authoritative placement constraints in FR-004, FR-011a, and FR-015.
- Identity validation service is required only for logged-in joins and must satisfy FR-013 availability behavior when unavailable.
- Dependency failures must produce retryable outcomes and no slot assignment per FR-013.

## Out of Scope

- Changing matchmaking algorithms or ranking policies.
- Spectator mode, beyond suggesting it as an alternative when late join is disallowed.

### Key Entities *(include if feature involves data)*

- **Match Session**: A live multiplayer game instance with current state, participants, and rules.
- **Lobby**: A joinable private session identified by code with capacity and join rules.
- **Join Request**: A player-initiated attempt to enter a match or lobby, including selected match type and optional lobby code.
- **Player Slot**: The assigned position for a player within a match session.
- **Session State Snapshot**: The synchronized game state sent to a joining player.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of successful join attempts place the player into a match and display synchronized state within 10 seconds under normal network conditions.
- **SC-002**: At least 99% of failed join attempts provide a clear, actionable message and a next-step option within 3 seconds of failure.
- **SC-003**: At least 90% of players can complete a successful join on the first attempt for either Random Match or Private Lobby when capacity exists.
- **SC-004**: Duplicate join submissions result in zero duplicate slot assignments in production telemetry over a rolling 30-day window.
- **SC-005**: At least 99% of dependency-unavailable join failures return a retryable outcome and no slot assignment within 3 seconds.
- **SC-006**: At least 99% of successful join snapshots are no more than 2 seconds stale at display time.
