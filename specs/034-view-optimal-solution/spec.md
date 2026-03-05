# Feature Specification: View Optimal Solution

**Feature Branch**: `034-view-optimal-solution`  
**Created**: 2026-03-05  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-34 from UCs and ATs, with branch prefix 034."

## Clarifications

### Session 2026-03-05

- Q: What completed solo games should be eligible for viewing optimal solution? → A: Any completed solo game owned by the player is eligible.
- Q: What display-time target should apply when showing an available optimal solution? → A: Show optimal solution within 1 second for at least 95% of valid requests.
- Q: How should access control apply to optimal-solution requests? → A: Only the owning player can view optimal solution for their completed games.
- Q: How should temporarily unavailable optimal-solution retrieval be handled? → A: Show a distinct temporary-unavailable message and allow manual retry.
- Q: For performance measurement, what should “normal operation” mean? → A: Owner-authorized requests for existing completed games under baseline load, excluding simulated outages/fault injection/network impairment.
- Q: Is accessibility/localization expansion part of UC-34 scope? → A: No; UC-34 uses existing product baseline accessibility/localization behavior with no new accessibility/localization requirements added by this feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Verified Optimal Path (Priority: P1)

As a solo player who has finished a solo game, I want to view an optimal connection path between the start and end players so I can compare it with my own result and validate correctness.

**Why this priority**: Showing a valid optimal path is the primary value of UC-34.

**Independent Test**: Complete a solo game, request optimal solution for any owned completed attempt, and verify the system displays a valid ordered path that connects the same start/end players using the minimum step count.

**Acceptance Scenarios**:

1. **Given** a solo game is completed, **When** the player requests View Optimal Solution, **Then** the system displays an ordered optimal connection path from the same start player to end player.
2. **Given** a controlled test pair with known minimum length `L`, **When** the player requests the optimal solution, **Then** the displayed path has length `L` and is not longer than minimum.
3. **Given** teammate relationship data is available, **When** an optimal solution is displayed, **Then** each adjacent player pair in the path is a valid teammate connection.
4. **Given** multiple minimum-length optimal paths exist for the same pair, **When** the player requests the optimal solution, **Then** the system may display any valid minimum-length path.
5. **Given** a completed solo game owned by another player, **When** the requester asks to view its optimal solution, **Then** access is denied and no optimal path details are shown.

---

### User Story 2 - Handle Unavailable Optimal Solution (Priority: P2)

As a solo player, I want clear feedback when the optimal solution is unavailable so I do not misinterpret missing data as a valid result.

**Why this priority**: Preventing misleading output preserves trust and supports recovery behavior.

**Independent Test**: Force an unavailable-optimal-solution condition after completion and verify the player sees an unavailable message with no partial or misleading optimal path.

**Acceptance Scenarios**:

1. **Given** a completed solo game and the system cannot compute or retrieve an optimal solution, **When** the player requests View Optimal Solution, **Then** the system informs the player that the optimal solution is unavailable.
2. **Given** an unavailable outcome, **When** feedback is shown, **Then** no partial or misleading optimal path is displayed.
3. **Given** an unavailable outcome, **When** the message is shown, **Then** the player remains in a stable review state and can continue or exit.

---

### User Story 3 - Cancel Optimal Solution View (Priority: P3)

As a solo player, I want to cancel or close optimal-solution viewing at any time so I can return to my prior flow without side effects.

**Why this priority**: Explicit user control is required by UC-34 extension flow.

**Independent Test**: Initiate optimal-solution viewing and cancel before or during display; verify no display after pre-cancel and no completed-game mutation in either cancel path.

**Acceptance Scenarios**:

1. **Given** the player has initiated View Optimal Solution, **When** the player cancels before display, **Then** the optimal solution is not shown.
2. **Given** the optimal solution is displayed, **When** the player closes it, **Then** the view closes and the player returns to prior state.
3. **Given** either cancel path, **When** the action completes, **Then** completed-game results remain unchanged.

### Edge Cases

- Multiple optimal paths with the same minimum step count exist; any displayed path must still be valid and minimum length.
- The player requests optimal solution repeatedly; each response must remain valid and minimum length for the same start/end pair.
- The system loses access to required teammate data after completion but before request; unavailable feedback must be shown without partial output.
- A request fails due to a temporary recoverable reason (for example, transient dependency unavailability or request-timeout conditions); distinct temporary-unavailable feedback must be shown with retry available.
- The player cancels while retrieval is in progress; no stale/late response should surface after cancel.
- Very short paths (direct connection) must still display start and end clearly.

## Requirements *(mandatory)*

### Assumptions

- This feature applies only to completed solo games.
- "Optimal solution" means a valid start-to-end connection path with the minimum possible number of steps.
- If multiple minimum-length paths exist, any one valid minimum-length path is acceptable.
- Viewing or canceling optimal-solution display is read-only and does not alter completed game results.
- For SC-007/FR-015, "normal operation" means owner-authorized requests for existing completed games under baseline load, excluding simulated outages, fault injection, and intentional network impairment.
- "Temporary recoverable reason" means a short-lived operational condition that can succeed on a later retry without changing game data (for example, transient dependency unavailability or request-timeout conditions); ownership denial and invalid/nonexistent completed-game context are not temporary recoverable reasons.
- Accessibility and localization enhancements are out of scope for UC-34; this feature relies on existing product-wide accessibility/localization baseline behavior.

### Dependencies

- Completed solo game records provide the start and end player context for the request.
- Teammate relationship data is available to validate optimal path correctness when retrievable.

### Functional Requirements

- **FR-001**: The system MUST allow a solo player to request an optimal solution after completing a solo game.
- **FR-001a**: The system MUST allow viewing optimal solution for any completed solo game owned by the requesting player, not only the most recent attempt.
- **FR-001b**: The system MUST deny optimal-solution access for completed games not owned by the requesting player.
- **FR-001c**: For ownership-denied requests, the system MUST return a clear access-denied outcome and MUST NOT disclose optimal-path content or path metadata.
- **FR-002**: The system MUST compute or retrieve an optimal connection path for the same start and end players from the completed game.
- **FR-003**: The system MUST display the optimal solution as an ordered player sequence connecting start to end.
- **FR-004**: The displayed optimal solution MUST include both start and end players.
- **FR-005**: The displayed optimal solution MUST satisfy teammate-relationship validity for every adjacent player pair.
- **FR-006**: The displayed optimal solution MUST use the minimum possible number of steps for the start/end pair.
- **FR-007**: When multiple minimum-length optimal paths exist, the system MAY display any valid minimum-length path.
- **FR-008**: If an optimal solution cannot be computed or retrieved, the system MUST inform the player that the optimal solution is unavailable.
- **FR-008a**: If optimal-solution retrieval fails for a temporary recoverable reason, the system MUST show a distinct temporary-unavailable message and allow manual retry.
- **FR-009**: For unavailable outcomes, the system MUST NOT display a partial or misleading optimal solution.
- **FR-010**: The system MUST allow the player to cancel or close optimal-solution viewing before or during display.
- **FR-011**: If canceled before display, the system MUST end the request without showing the optimal solution.
- **FR-012**: If canceled during display, the system MUST close the view and return the player to prior state.
- **FR-013**: View and cancel actions MUST NOT modify completed game results.
- **FR-014**: The displayed optimal solution MUST be presented as a numbered ordered sequence with explicit start and end labels so players can identify path order and endpoints without inference.
- **FR-015**: In normal operation, for valid requests with available optimal solution, the system MUST display the optimal solution within 1 second for at least 95% of requests.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping solution retrieval/verification in backend-owned services and presentation in player-facing UI flow.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing ownership boundaries: SQLite ownership for identity/profile/social data remains unchanged, and Neo4j ownership for NHL graph validation remains unchanged.
- **CR-003 (Security)**: The feature MUST enforce session-based access so only the owning player can request and view optimal solutions for their completed solo games.
- **CR-004 (Real-Time Integrity)**: The feature MUST maintain read-only authoritative completed-game result behavior; viewing/canceling optimal-solution flow must be deterministic and non-mutating.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include valid optimal-path display, minimum-step correctness, unavailable handling, and cancel behavior before merge.
- **CR-006 (Traceability)**: User stories MUST map to `UCs/UC-34.md`, scenario narrative in `SCs/SC-34.md`, and `ATs/AT-34.md` tests AT-34-01 through AT-34-07.
- **CR-007 (Documentation)**: Player-facing guidance MUST describe what “optimal solution” means and why unavailable outcomes can occur.

### Key Entities *(include if feature involves data)*

- **Completed Solo Game**: A finished solo attempt with start/end player context and ownership information.
- **Optimal Solution Path**: An ordered player sequence that is valid and minimum-length for a completed game’s start/end pair.
- **Optimal Solution Request**: A player-initiated action to view or cancel viewing of the optimal solution.
- **Optimal Solution Availability State**: The request outcome indicating either displayable optimal solution or unavailable outcome with player feedback.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 completed solo games with available solutions, 100% display an optimal path that includes both start and end players.
- **SC-002**: In acceptance testing of at least 100 controlled start/end pairs with known minimum length, 100% of displayed optimal paths match the minimum step count.
- **SC-003**: In acceptance testing of at least 100 displayed optimal paths, 100% of adjacent player pairs are valid teammate connections.
- **SC-004**: In acceptance testing of at least 50 unavailable-solution scenarios, 100% show unavailable feedback and 0% show partial/misleading optimal paths.
- **SC-005**: In acceptance testing of at least 50 cancel interactions, 100% return the player to prior flow without modifying completed-game results.
- **SC-006**: In usability review with at least 20 players, at least 90% correctly identify start player, end player, and path order on first view.
- **SC-007**: In a test set of at least 300 valid requests with available optimal solution under normal operation, at least 95% display within 1 second.
