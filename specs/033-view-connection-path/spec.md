# Feature Specification: View Full Connection Path

**Feature Branch**: `033-view-connection-path`  
**Created**: 2026-03-04  
**Status**: Ready for Implementation  
**Input**: User description: "Create the specification for UC-33 from UCs and ATs, with branch prefix 033."

## Clarifications

### Session 2026-03-04

- Q: What level of per-step detail should be shown in the full connection path? → A: Show player name + teammate context (team and overlap season) for each step.
- Q: What display-time target should apply when showing a valid full connection path? → A: Show full path within 1 second for at least 95% of valid requests.
- Q: Which completed attempts should be viewable in this feature? → A: Any completed attempt owned by the player can be viewed.
- Q: How should temporary path-retrieval failures be handled? → A: Show a distinct temporary-unavailable message and allow manual retry.
- Q: What accessibility baseline should full path view satisfy in this feature? → A: No accessibility requirements needed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Show Complete Path After Valid Completion (Priority: P1)

As a solo player who completed a valid challenge, I want to view the full ordered player-to-player path so I can understand how the connection was formed.

**Why this priority**: Displaying the complete path after valid completion is the core value and primary success condition of UC-33.

**Independent Test**: Complete a challenge with a known valid stored path, request Full Connection Path, and verify the full ordered sequence including start and end players is shown.

**Acceptance Scenarios**:

1. **Given** a solo player has completed a valid challenge and a full path is stored, **When** the player requests the full connection path, **Then** the system displays the complete ordered path from start player to end player.
2. **Given** a stored valid path `P0 -> P1 -> ... -> Pn`, **When** the player views full connection path, **Then** the displayed sequence matches the stored order exactly with no missing or extra players.
3. **Given** a valid completed challenge, **When** the player opens and closes full path view repeatedly, **Then** each view shows the same stored path and no challenge data is changed.

---

### User Story 2 - Handle Invalid or Incomplete Connection Requests (Priority: P2)

As a solo player, I want clear feedback when no valid full path exists so I do not misinterpret incomplete or invalid attempts as complete results.

**Why this priority**: Preventing misleading output is required for trust and aligns with UC-33 extension 1a.

**Independent Test**: Attempt to view full path for an invalid or incomplete connection and verify an explanatory message is shown with no partial "full path" displayed.

**Acceptance Scenarios**:

1. **Given** the player connection is invalid or incomplete and no valid full path is stored, **When** the player requests full connection path, **Then** the system informs the player the full path cannot be displayed and does not present a misleading full path.

---

### User Story 3 - Cancel Path View Request (Priority: P3)

As a solo player, I want to cancel viewing the path at any point so I can return to my previous state without side effects.

**Why this priority**: Supports user control and aligns with UC-33 extension 2a.

**Independent Test**: Initiate full-path view and cancel before or during display, then verify return to prior state without data changes.

**Acceptance Scenarios**:

1. **Given** a player initiates full path view, **When** the player cancels before path display completes, **Then** the path is not shown and the player returns to the prior state.
2. **Given** the full path is currently displayed, **When** the player closes or cancels the path view, **Then** the view is dismissed and challenge summary flow continues without modifying stored path data.

### Edge Cases

- The stored path contains only two players (start and end directly connected); both endpoints must still be displayed in correct order.
- The player requests full path immediately after challenge completion while completion state is still finalizing; the system must provide either the correct full path or the invalid/incomplete explanation, never a partial full-path result.
- The player triggers repeated rapid full-path requests; responses for the same unchanged completed attempt must remain consistent.
- A previously completed attempt has no retrievable stored path due to missing result data; the system must treat the request as unavailable and present non-misleading feedback.
- Temporary retrieval failure for an otherwise valid owned attempt must show temporary-unavailable feedback (not invalid/incomplete) with a retry path.
- Very long valid paths must remain readable without hiding path segments unless a clear user-controlled reveal mechanism is provided.

## Requirements *(mandatory)*

### Assumptions

- This feature applies to solo challenge sessions and their post-completion review flow.
- This feature allows viewing full connection paths for any completed solo attempt owned by the requesting player.
- A valid completed challenge stores one authoritative ordered path for that attempt.
- "Full connection path" means the entire start-to-end sequence for that completed attempt, inclusive of both endpoints.
- Canceling path view is a presentation action only and does not alter attempt validity or stored results.
- No additional accessibility requirements are introduced in this feature scope.
- For SC-007 measurement, "normal operation" means owner-authorized requests for existing completed attempts under baseline test load, without simulated outages, injected faults, or intentional network impairment.

### Dependencies

- Challenge completion status and stored path data are available from the existing solo challenge result flow.
- Session access checks already ensure a player can view only their own attempt results.

### Functional Requirements

- **FR-001**: The system MUST allow a solo player to request viewing the full connection path after completing a challenge attempt.
- **FR-001a**: The system MUST allow the player to request full-path view for any completed attempt they own, not only the most recent attempt.
- **FR-002**: For a valid completed attempt, the system MUST retrieve the stored full connection path for that specific attempt.
- **FR-003**: The system MUST display the full path in exact stored order from start player to end player.
- **FR-004**: The displayed full path MUST include both the start player and end player.
- **FR-005**: The system MUST satisfy FR-005a and FR-005b so start and end players are identifiable through objective display rules.
- **FR-005b**: Readable format MUST include explicit step order indicators and preserve full sequence visibility so each displayed step can be distinguished without ambiguity.
- **FR-005a**: Each path step MUST display player name plus teammate context (team and overlap season) for that connection step.
- **FR-006**: Repeated full-path views for the same unchanged valid attempt MUST return identical player sequences.
- **FR-007**: Viewing the full path MUST be read-only and MUST NOT modify stored path data.
- **FR-008**: If the connection is invalid, incomplete, or lacks a valid stored full path, the system MUST inform the player that full path display is unavailable.
- **FR-009**: When full path display is unavailable, the system MUST NOT present a partial or misleading result as a full path.
- **FR-010**: The system MUST allow the player to cancel or close the full-path request before or during display.
- **FR-011**: If canceled before display completion, the system MUST end the request without showing the full path and return the player to the prior state.
- **FR-012**: If canceled during display, the system MUST close the path view and preserve unchanged stored attempt data.
- **FR-013**: In normal operation, for valid full-path requests, the system MUST display the full connection path within 1 second for at least 95% of requests.
- **FR-014**: If full-path retrieval fails for a temporary reason, the system MUST show a distinct temporary-unavailable message and allow the player to retry manually.
- **FR-014a**: "Temporary reason" means a recoverable retrieval interruption for an otherwise eligible completed attempt (for example transient dependency unavailability, timeout, or short-lived read failure) where the attempt validity is unchanged and a later retry can succeed.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping path retrieval and validity checks in backend-owned game-result services and path presentation in player-facing UI flow.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing ownership boundaries where identity/profile ownership remains unchanged and NHL graph/path validation ownership remains unchanged.
- **CR-003 (Security)**: The feature MUST enforce session-based access so only the owning player can view that attempt's full connection path.
- **CR-004 (Real-Time Integrity)**: The feature MUST ensure the displayed path reflects one authoritative stored result for the completed attempt and must not mutate result state through view/cancel actions.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include valid-path display, exact-order correctness, repeated-view consistency, invalid/incomplete handling, and cancel behavior prior to merge.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-33.md` main scenario and `ATs/AT-33.md` tests AT-33-01 through AT-33-04; User Story 2 maps to `UCs/UC-33.md` extension 1a and `ATs/AT-33.md` test AT-33-05; User Story 3 maps to `UCs/UC-33.md` extension 2a and `ATs/AT-33.md` test AT-33-06; scenario narrative alignment is provided by `SCs/SC-33.md`.
- **CR-007 (Documentation)**: Player-facing help text and result-view guidance MUST describe what "full connection path" includes and when it may be unavailable.

### Key Entities *(include if feature involves data)*

- **Completed Connection Attempt**: A finished solo challenge result with completion status and ownership context.
- **Full Connection Path**: The authoritative ordered list of NHL players linking start to end for a completed valid attempt.
- **Path View Request**: A player action to open, view, or cancel display of the full connection path for a specific completed attempt.
- **Path View Availability State**: The request outcome indicating either displayable full path or unavailable full path with reason semantics.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 valid completed attempts, 100% display the full path including both start and end players.
- **SC-002**: In acceptance testing of at least 100 stored known-order paths, 100% of displayed sequences match stored order exactly with no added or missing players.
- **SC-003**: In acceptance testing of at least 50 repeated-view trials on unchanged attempts, 100% return identical path content across views.
- **SC-004**: In acceptance testing of at least 50 invalid/incomplete attempts, 100% show unavailable-path feedback and 0% display a partial/misleading "full path" result.
- **SC-005**: In acceptance testing of at least 50 cancel interactions (before and during display), 100% return the player to prior flow without modifying stored connection data.
- **SC-006**: In usability review with at least 20 players, at least 90% can correctly identify start and end players from the displayed full path on first view.
- **SC-007**: In a test set of at least 300 valid full-path requests under normal operation, at least 95% display the full path within 1 second.
