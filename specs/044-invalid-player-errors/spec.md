# Feature Specification: Clear Invalid Submission Errors

**Feature Branch**: `044-invalid-player-errors`  
**Created**: 2026-03-03  
**Status**: Draft  
**Input**: User description: "UC-44 Display Clear Error Messages for Invalid Player Submission"

## Clarifications

### Session 2026-03-03

- Q: What rule should determine which single error message is shown when multiple invalid conditions are true for the same submission? → A: Show each message, separately.
- Q: How should turn timing behave when a submission is rejected as invalid? → A: Keep turn timer running normally during error handling.
- Q: In powerup-blocked errors, how much opponent detail should be shown? → A: Show opponent display name and that their active powerup caused the block.
- Q: If validation services are temporarily unavailable, how long should automatic retry attempts continue before requiring manual retry? → A: Auto-retry for up to 30 seconds, then require manual retry.
- Q: How should invalid submission messages be dismissed? → A: Auto-dismiss all messages after 3 seconds.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Show Immediate Invalid Submission Feedback (Priority: P1)

As a player taking a turn, I want immediate and clear feedback when my submitted player is invalid so I can correct the move without guessing.

**Why this priority**: This is the core user value of UC-44 and prevents stalled or confusing gameplay.

**Independent Test**: Can be fully tested by submitting invalid player names during an active session and verifying immediate, understandable rejection plus correction guidance.

**Acceptance Scenarios**:

1. **Given** an active game session and available validation sources, **When** the player submits an unrecognized player, **Then** the system rejects the submission and displays a clear message that the player is not recognized and how to correct it.
2. **Given** an active game session, **When** the player submits any invalid player, **Then** the system emits rejection feedback in the same submission cycle without requiring page refresh or extra user actions.
3. **Given** a rejected invalid submission, **When** the player submits a valid correction, **Then** the system accepts the corrected submission and gameplay continues normally.

---

### User Story 2 - Explain Specific Validation Failure Types (Priority: P2)

As a player, I want the error text to identify the exact rule that failed so I can choose the right correction quickly.

**Why this priority**: Specific reasons reduce trial-and-error and improve user confidence in rule enforcement.

**Independent Test**: Can be fully tested by triggering each invalid condition independently (invalid teammate connection, duplicate player, powerup block, unknown player) and verifying reason-specific messaging.

**Acceptance Scenarios**:

1. **Given** a submitted player was never a teammate of the previous player, **When** validation runs, **Then** the system rejects the submission and displays an invalid-connection message naming both players.
2. **Given** a submitted player already exists in match history, **When** validation runs, **Then** the system rejects the submission and displays a duplicate-submission message naming the repeated player.
3. **Given** a submitted player is blocked by an active opponent powerup, **When** validation runs, **Then** the system rejects the submission and displays a blocked-player message naming the blocked player and blocking opponent context.

---

### User Story 3 - Preserve Match Integrity During Error States (Priority: P3)

As a player, I want rejected submissions and canceled attempts to leave game progress unchanged so match flow remains fair and consistent.

**Why this priority**: Prevents hidden state corruption and protects competitive fairness in turn-based play.

**Independent Test**: Can be tested by recording visible state, submitting invalid entries or canceling input, and verifying no turn/progress advancement until a valid move is accepted.

**Acceptance Scenarios**:

1. **Given** a player is at a turn point that normally advances progress, **When** the player submits an invalid entry, **Then** current turn state, chain progress, and visible counters remain unchanged.
2. **Given** a player starts a submission but cancels before submitting, **When** the cancellation is confirmed, **Then** no validation runs, no error message is shown, and match state remains unchanged.
3. **Given** validation services are temporarily unavailable, **When** the player submits a player for validation, **Then** the system rejects acceptance, shows a temporary-unavailable message, and provides a clear retry action.
4. **Given** a participant disconnects while invalid-submission messages or retry-window state are active, **When** the participant reconnects before timeout, **Then** the client receives current authoritative turn/timer state and active error/retry context before accepting further input.

### Edge Cases

- Player input contains extra spaces, case differences, or minor formatting variation and still cannot be matched to a recognized player.
- Multiple invalid reasons apply at once (for example, duplicate and blocked): the system presents each applicable reason as a separate message in the same rejection response.
- A validation-unavailable message appears and the player retries immediately after service recovery.
- The player submits repeated invalid attempts in a row; each attempt returns prompt feedback without progressing match state.
- A cancellation occurs while validation is in progress; the system returns to stable state without partial advancement.
- Overlapping rejection message behavior follows FR-017.
- Retry-window boundary is exact: automatic retry is allowed through 30.000 seconds after retry start and manual retry becomes required at the first moment after that boundary.
- A participant disconnects during invalid-submission handling or retry-window progression and reconnects: server-authoritative timer, turn state, and retry eligibility remain canonical and are resynchronized deterministically.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST validate each submitted player during an active game turn before accepting the move.
- **FR-002**: The system MUST reject invalid submissions and provide an error message immediately after validation failure.
- **FR-003**: Error messaging MUST identify specific failure reasons in player-facing language.
- **FR-004**: For unknown players, the system MUST state that the player is not recognized and provide a corrective next step.
- **FR-005**: For invalid teammate connections, the system MUST indicate that the submitted player was not a teammate of the previous player and reference both players.
- **FR-006**: For duplicate submissions, the system MUST indicate that the submitted player has already been used in the current match.
- **FR-007**: For powerup-blocked submissions, the system MUST indicate that the player is blocked, include the blocking opponent display name, and state that the opponent's active powerup caused the block.
- **FR-008**: If validation cannot be performed because validation data is unavailable, the system MUST show a temporary unavailability message and present retry guidance.
- **FR-009**: Rejected submissions MUST NOT advance turn state, progress chain, or visible match counters.
- **FR-010**: After an error message, the player MUST be able to submit a corrected player within the same turn context.
- **FR-011**: Canceling a submission before completion MUST end the attempt without validation, without error display, and without match-state changes.
- **FR-012**: Error text MUST satisfy ELQ-001 (what failed + what to do next + no disallowed jargon) for every rejected reason message.
- **FR-013**: If multiple validation failures apply to a single submission, the system MUST present each applicable failure as a separate error message in that same rejection event.
- **FR-014**: Invalid submission handling MUST NOT pause or reset the active turn timer; timer countdown continues normally while errors are displayed.
- **FR-015**: When validation services are temporarily unavailable, the system MUST automatically retry validation attempts for up to 30 seconds before requiring explicit manual retry by the player.
- **FR-016**: Invalid submission messages MUST automatically dismiss after 3 seconds if the player takes no action.
- **FR-017**: If a new invalid submission is rejected while prior error messages are still visible, the prior message group MUST be replaced by the new rejection message group and the 3-second dismissal timer restarts for the new group.
- **FR-018**: Input normalization requirements MUST be explicit: leading/trailing spaces and case differences are normalized before validation, and if still invalid, the returned guidance MUST state whether correction should be spelling change or different-player selection.
- **FR-019**: Validation-unavailable retry boundary semantics MUST be explicit: auto-retry remains active through 30.000 seconds from retry start; manual retry is required immediately after the boundary is crossed.
- **FR-020**: The feature MUST emit operational signals for rejected reason category, timer-integrity outcome (`unchanged`), and retry-window terminal outcome (`recovered` or `manual_retry_required`) so requirement-level observability is defined.
- **FR-021**: If a participant disconnects during invalid-submission handling (including visible rejection messages or active validation-unavailable retry window), the server MUST preserve authoritative turn/timer/retry state and, on reconnect, MUST deliver current authoritative state plus active invalid-submission context before further submissions are accepted.

### Non-Functional Requirements

- **NFR-001 (Feedback Latency)**: For invalid submissions, player-visible rejection feedback MUST be rendered within 2 seconds of submission in acceptance/integration verification runs.
- **NFR-002 (Reconnect Recovery Timing)**: For disconnect/reconnect during active invalid-submission handling, 95% of reconnect recoveries MUST restore authoritative state plus active error/retry context within 5 seconds in controlled integration verification runs.
- **NFR-003 (Error Language Quality)**: In automated contract validation runs, 100% of invalid-submission reason messages MUST satisfy ELQ-001 and zero messages may include disallowed technical-jargon phrases.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve existing gameplay validation boundaries and identify affected frontend and backend paths before implementation planning.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing data ownership boundaries and avoid introducing new ownership changes for identity/profile or gameplay graph data.
- **CR-003 (Security)**: The feature MUST apply existing authenticated session and role constraints consistently so players only receive validation outcomes for their active match context.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST keep authoritative turn outcomes consistent across participants when invalid submissions are rejected.
- **CR-005 (Testing and CI)**: Automated acceptance and integration coverage MUST verify all invalid-submission paths and state-integrity expectations before merge.
- **CR-006 (Traceability)**: The feature MUST map scenarios and requirements to `UCs/UC-44.md`, `SCs/SC-44.md`, and `ATs/AT-44.md`.
- **CR-007 (Documentation)**: User-facing gameplay help or validation guidance documentation MUST be updated if message behavior changes.

### Acceptance Scenario to Requirement Mapping

- **AS-001 (Unknown player rejection)**: FR-001, FR-002, FR-004, FR-012, FR-018
- **AS-002 (Immediate error visibility)**: FR-002, FR-003, FR-012
- **AS-003 (Corrected resubmission)**: FR-010, FR-014
- **AS-004 (Invalid connection reason)**: FR-005, FR-013
- **AS-005 (Duplicate reason)**: FR-006, FR-013
- **AS-006 (Powerup-blocked reason with opponent context)**: FR-007, FR-013
- **AS-007 (State unchanged on rejection)**: FR-009, FR-014
- **AS-008 (Cancel without validation)**: FR-011
- **AS-009 (Validation unavailable flow)**: FR-008, FR-015, FR-019
- **AS-010 (Repeated invalid submissions message lifecycle)**: FR-016, FR-017
- **AS-011 (Disconnect/reconnect during invalid flow)**: FR-014, FR-019, FR-021, NFR-002

### Terminology and Quality Definitions

- **Player-facing language**: wording understandable by non-technical players, with no internal system jargon.
- **Clear message**: message identifies the failure reason category and provides a specific correction action.
- **Understandable guidance**: a player can state both "what failed" and "what to do next" after one read.
- **Error message group**: all messages returned for a single rejected submission, displayed and dismissed as one bundle.
- **Allowed player-facing wording examples**: "Player not found: check spelling", "Duplicate submission: choose a different player".
- **Disallowed technical-jargon examples**: "Graph traversal failed", "validation pipeline exception".

### Error Language Quality Rubric

- **ELQ-001 (Deterministic message-quality rule)**:
  - Each rejected reason message MUST include a **what-failed clause** naming the failure category and affected player/value.
  - Each rejected reason message MUST include a **next-step clause** containing an explicit player action (for example: check spelling, choose a different player, retry now).
  - Messages MUST NOT contain disallowed jargon terms listed above (or close variants such as "pipeline error", "traversal exception").
  - ELQ-001 compliance is verified by automated contract assertions over serialized response payload text.

### Key Entities *(include if feature involves data)*

- **Player Submission Attempt**: A single player-provided move candidate in an active turn, including entered player value, submission status, and timestamp context.
- **Validation Outcome**: The result of evaluating a submission attempt, including accepted/rejected status, failure reason category, and user-facing guidance.
- **Match State Snapshot**: The turn-specific progression state used to confirm no advancement occurs on rejected or canceled submissions.
- **Blocking Effect Context**: Active opponent-imposed restriction context required to explain powerup-based rejection reasons.

### Assumptions

- Gameplay supports both single-player and multiplayer contexts where invalid submissions can occur.
- Player-facing wording can vary stylistically as long as required clarity and specificity outcomes are met.
- Existing gameplay rules support reporting multiple applicable validation failures for a single rejected submission.
- Temporary validation unavailability is recoverable, and retry is the expected user action.

### Traceability Mapping

- **UC Mapping**: `UCs/UC-44.md` (primary and extensions 1a, 2a, 3a, 3b, 3c, 3d)
- **Scenario Mapping**: `SCs/SC-44.md` (main success and all alternates)
- **Acceptance Test Mapping**:
  - AS-001/AS-002 -> `ATs/AT-44.md` (AT-44-01, AT-44-02, AT-44-07)
  - AS-003 -> `ATs/AT-44.md` (AT-44-04)
  - AS-004/AS-005/AS-006 -> `ATs/AT-44.md` (AT-44-08, AT-44-09, AT-44-10)
  - AS-007 -> `ATs/AT-44.md` (AT-44-03)
  - AS-008 -> `ATs/AT-44.md` (AT-44-06)
  - AS-009 -> `ATs/AT-44.md` (AT-44-05)
  - AS-010 -> `ATs/AT-44.md` (AT-44-02 timing expectations, plus repeated invalid submission edge-case coverage)
  - AS-011 -> `ATs/AT-44.md` (disconnect/reconnect invalid-flow consistency variant)
  - FR-020 observability -> validated in planning/task-level quality checks under CR-005.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of invalid submissions surface an error message to the player within 2 seconds of submission.
- **SC-002**: In acceptance testing, 100% of covered invalid reason categories (unknown player, invalid teammate, duplicate, blocked, validation unavailable) produce distinct, understandable guidance.
- **SC-003**: In acceptance testing, 100% of rejected or canceled submissions leave turn state, progress chain, and visible counters unchanged.
- **SC-004**: In a scenario-based usability review using at least 20 participants and a consistent scripted prompt, at least 90% correctly identify both the failure reason and corrective next step from the displayed message on first read.
- **SC-005**: In acceptance testing, 100% of cases allow a valid corrected submission after an error without requiring session reset or manual recovery.
- **SC-006**: In acceptance testing, 100% of temporary validation-unavailable events transition to a manual retry prompt within 30 seconds when automatic retry does not recover service.
