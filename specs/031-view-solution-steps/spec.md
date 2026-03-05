# Feature Specification: View Number of Steps in Solution

**Feature Branch**: `031-view-solution-steps`  
**Created**: 2026-03-03  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-31 from UCs and ATs, with branch prefix 031."

## Clarifications

### Session 2026-03-03

- Q: What is the maximum acceptable wait time to show step count after the player requests solution details? → A: Show within 500 ms in normal conditions.
- Q: If step data is not immediately readable right after completion, how should the system handle the request? → A: Automatically retry briefly, then show result or unavailable message.
- Q: What should the maximum automatic retry window be before showing "step info unavailable"? → A: Retry up to 1 second total.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Step Count After Completion (Priority: P1)

As a solo player who just completed a valid connection challenge, I want to see how many steps my submitted solution used so I can evaluate my performance.

**Why this priority**: This is the core user value defined by UC-31 and the primary reason this feature exists.

**Independent Test**: Can be fully tested by completing a valid challenge, requesting solution details, and confirming a labeled step count is shown.

**Acceptance Scenarios**:

1. **Given** a solo player has completed a valid solution and the completed solution is stored, **When** the player requests solution details, **Then** the system displays the total number of steps in that solution with a clear label.
2. **Given** a solo player completed a valid solution with known step count `N`, **When** the player views solution details, **Then** the displayed step count equals `N`.
3. **Given** a solo player has just completed a valid solution, **When** the player immediately requests solution details, **Then** the step count is available without restarting or reloading the session.
4. **Given** a valid completed attempt where step data is temporarily unreadable at request time, **When** the player requests solution details, **Then** the system applies automatic retry and returns either the correct labeled step count or an explicit unavailable result within 1 second of the initial request.

---

### User Story 2 - Get Clear Feedback When Step Count Is Unavailable (Priority: P2)

As a solo player with an invalid or incomplete attempt, I want clear feedback when I try to view step details so I understand why a step count is not shown.

**Why this priority**: This prevents confusion and aligns with the UC extension path for invalid or incomplete solutions.

**Independent Test**: Can be tested by attempting to view solution details for an invalid or incomplete attempt and verifying no step count appears and an explanatory message is shown.

**Acceptance Scenarios**:

1. **Given** the player's attempt is invalid or incomplete, **When** the player requests solution details, **Then** the system informs the player that step information is unavailable and does not show a step count.
2. **Given** a valid completed attempt where step data remains unreadable through the full retry window, **When** the player requests solution details, **Then** the system returns explicit unavailable feedback and no numeric step count.

---

### User Story 3 - Repeated Views Preserve Results (Priority: P3)

As a solo player reviewing my completed attempt, I want repeated views of solution details to show the same step count so I can trust that viewing does not alter my results.

**Why this priority**: Ensures reliability and protects confidence in post-completion result review.

**Independent Test**: Can be tested by viewing solution details multiple times for the same completed attempt and verifying the value remains unchanged.

**Acceptance Scenarios**:

1. **Given** a completed valid solution with stored step count `N`, **When** the player requests solution details multiple times, **Then** each view shows the same step count `N` and the completed solution remains unchanged.

### Edge Cases

- Player completes the challenge in a single valid step; the displayed count must be `1`, not `0`.
- For completed attempts, displayed step count must always be a positive whole number; `0` and negative values are invalid.
- Player triggers "view solution details" immediately at completion while result data is still being finalized; the system must either display the correct count or clearly report temporary unavailability without showing an incorrect value.
- Player attempts to view details for a session that has no stored completed solution; the system must show unavailable-step-info feedback and no numeric count.
- Player repeats the view action rapidly; all responses must remain consistent for the same completed attempt and must not degrade into conflicting available/unavailable results for unchanged attempt data.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow a solo player to request solution details after completing a challenge attempt.
- **FR-002**: For a valid completed solution, the system MUST retrieve the stored solution path for that specific completed attempt.
- **FR-003**: The system MUST calculate the step count as the total number of valid teammate guesses in the stored solution path.
- **FR-004**: The system MUST display the step count as a clearly labeled value indicating it represents the player's total steps.
- **FR-005**: The system MUST ensure the displayed step count matches the stored solution data for the completed attempt.
- **FR-006**: The system MUST make the step count available immediately after a valid completion within the same active session.
- **FR-007**: If the attempt is invalid, incomplete, or missing completed-solution data, the system MUST show that step information is unavailable and MUST NOT display a numeric step count.
- **FR-008**: Viewing solution details MUST be read-only and MUST NOT modify stored completed-solution data or the recorded step count.
- **FR-009**: For available outcomes, repeated requests to view solution details for the same completed attempt MUST return the same step count unless the underlying completed attempt data changes through an explicit user action outside this feature.
- **FR-010**: For valid completed attempts in normal operating conditions, the system MUST display the step count within 500 milliseconds of the player requesting solution details.
- **FR-011**: If step data is temporarily unavailable immediately after completion, the system MUST perform an automatic bounded retry before returning a final response.
- **FR-012**: After the automatic bounded retry window ends without readable valid step data, the system MUST show step information as unavailable and MUST NOT display a numeric count.
- **FR-013**: The automatic retry window for temporarily unavailable step data MUST NOT exceed 1 second total from the initial view request.
- **FR-014**: For any completed attempt, displayed step count MUST be a positive whole number (`>=1`) and MUST NOT be `0` or negative.
- **FR-015**: Rapid repeated solution-details requests for the same unchanged completed attempt MUST remain internally consistent, returning either the same available step count or the same unavailable reason semantics under the same request conditions.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by limiting player interaction to requesting and viewing solution details while backend services own retrieval and step-count determination for completed attempts.
- **CR-002 (Data Boundaries)**: The feature MUST keep identity/profile ownership unchanged and operate only on session-domain completed-attempt solution data used for gameplay result review.
- **CR-003 (Security)**: The feature MUST enforce existing session access rules so only the session owner of a solo attempt can view that attempt's step details.
- **CR-004 (Real-Time Integrity)**: If a player requests step details at the completion boundary, the displayed result MUST reflect authoritative completed-attempt state and must not present conflicting counts across repeated views in the same session.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include successful view, count correctness, immediate availability, repeated-view consistency, and invalid/incomplete-attempt behavior before merge.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-31.md` main flow, `SCs/SC-31.md` main narrative, and `ATs/AT-31.md` tests AT-31-01, AT-31-02, AT-31-03, and AT-31-06; User Story 2 maps to `UCs/UC-31.md` extension 1a, `SCs/SC-31.md` alternative 1a, and `ATs/AT-31.md` test AT-31-05; User Story 3 maps to `ATs/AT-31.md` test AT-31-04. FR-to-scenario mapping: FR-010 maps to User Story 1 Scenario 3 and SC-006; FR-011 maps to User Story 1 Scenario 4; FR-012 maps to User Story 2 Scenario 2; FR-013 maps to User Story 1 Scenario 4 and User Story 2 Scenario 2; FR-014 maps to Edge Cases (positive whole-number constraint) and User Story 1 Scenario 2; FR-015 maps to User Story 3 and Edge Cases (no conflicting available/unavailable degradation under unchanged conditions).
- **CR-007 (Documentation)**: Player-facing solution-details wording and project feature documentation MUST be updated to describe what "step count" represents and when it is unavailable.

### Assumptions

- "View solution details" exists as a player-initiated action in the solo-player flow.
- A "step" equals one valid teammate guess in the completed solution path.
- This feature applies to solo play only and does not alter multiplayer result display behavior.

### Dependencies

- The solo-play results flow MUST continue to provide a reachable "View Solution Details" action for completed attempts.
- The completed-attempt retrieval service MUST provide authoritative attempt status and stored path data needed to derive step count.

### Operational Definitions

- **Normal operating conditions**: request is for an owned completed solo attempt, session validation succeeds, and no active dependency outage/degradation incident is present for solution retrieval.

### Key Entities *(include if feature involves data)*

- **Completed Solution Attempt**: A finished solo challenge attempt containing challenge context, completion status, and the stored ordered solution path used for result review.
- **Solution Step Count**: A derived numeric summary representing the number of valid teammate guesses in a completed solution attempt.
- **Step Availability State**: Result state for the view request indicating either a displayable step count or an unavailable reason for invalid/incomplete/missing completion data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of valid completed solo attempts show a labeled step count when players request solution details in acceptance testing.
- **SC-002**: 100% of sampled completed attempts with known stored step count `N` display exactly `N` during acceptance testing.
- **SC-003**: At least 95% of players in usability checks can correctly explain what the displayed number represents after viewing the result once.
- **SC-004**: 100% of invalid or incomplete attempts tested show an unavailable-step-information message and no numeric step count.
- **SC-005**: 100% of repeated-view tests for the same completed attempt return identical step counts.
- **SC-006**: In normal operating conditions, at least 95% of valid step-count view requests display the labeled result within 500 milliseconds.
