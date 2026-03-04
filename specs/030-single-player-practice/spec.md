# Feature Specification: Connect Two Random NHL Players in Single-Player Practice

**Feature Branch**: `[030-single-player-practice]`  
**Created**: 2026-03-03  
**Status**: Draft  
**Input**: User description: "Create specification for UC-30 from UCs/UC-30.md and ATs/AT-30.md"

## Clarifications

### Session 2026-03-03

- Q: Should single-player practice attempts persist beyond the current session? → A: Keep practice attempts session-only; do not persist completion/abandonment history after the session ends.
- Q: When should the known shortest-path length be revealed to the player? → A: Show the known shortest-path length only after the challenge is completed.
- Q: Should players be allowed to resubmit players already used earlier in the same attempt? → A: Disallow repeated players within the same attempt, including revisiting earlier chain players.
- Q: How should repeated random-pair generation failures be handled? → A: Perform up to 3 automatic retries, then show a stable failure state with a manual “Try Again” action.
- Q: How should slow challenge generation/validation be handled at startup? → A: If startup generation/validation exceeds 15 seconds, fail startup gracefully and show retry flow.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start Solo Practice Challenge (Priority: P1)

As a solo player, I can start a single-player practice challenge and receive a random start player and end player so I can begin a playable connection puzzle immediately.

**Why this priority**: Without a valid challenge generation flow, no practice gameplay can occur.

**Independent Test**: Can be fully tested by starting Single-Player Practice and confirming a valid challenge starts with both players shown and the attempt active.

**Acceptance Scenarios**:

1. **Given** the player is on the landing page and practice mode is available, **When** the player selects Single-Player Practice, **Then** the system starts a new practice attempt and displays both Start Player and End Player.
2. **Given** the player starts Single-Player Practice, **When** the challenge is created, **Then** the system enables player input and shows an in-progress state including Start Player, End Player, current player, accepted chain sequence, and current step count.
3. **Given** the system cannot generate a valid random pair with a confirmable connection, **When** the player attempts to start Single-Player Practice, **Then** the system informs the player and offers a retry option without starting a broken attempt.

---

### User Story 2 - Build and Complete Connection Chain (Priority: P1)

As a solo player, I can submit teammate connections from the current player until I reach the end player so I can complete the challenge and compare my performance with the known shortest path length.

**Why this priority**: This is the core gameplay loop and primary value of the feature.

**Independent Test**: Can be fully tested by submitting valid teammate connections through to the End Player and verifying completion, chain progression, and final metrics.

**Acceptance Scenarios**:

1. **Given** a practice attempt is active with a current player, **When** the player submits a recognized NHL player who is a valid teammate of the current player, **Then** the system accepts the submission, advances the current player, updates the visible chain, and increments the step count.
2. **Given** an active practice attempt, **When** the player submits valid teammate connections that eventually reach the End Player, **Then** the system marks the attempt complete, ends further submissions for that attempt, and shows completion confirmation.
3. **Given** a completed practice attempt, **When** completion results are shown, **Then** the system displays the player step count and known shortest-path length with clear labels.

---

### User Story 3 - Handle Invalid Inputs and Exit Safely (Priority: P2)

As a solo player, I receive clear feedback when a submission is invalid and can exit an attempt at any time without false completion so I can recover quickly and control my session.

**Why this priority**: Strong error handling and exit behavior protect user trust and prevent confusing progress states.

**Independent Test**: Can be fully tested by submitting invalid teammate and unrecognized player inputs, then exiting mid-attempt and verifying no false progress or completion is recorded.

**Acceptance Scenarios**:

1. **Given** an active attempt with current player P, **When** the player submits a recognized NHL player who is not a teammate of P, **Then** the system rejects the submission, keeps current player P unchanged, shows an invalid-connection message, and requests another submission.
2. **Given** an active attempt, **When** the player submits an unrecognized or invalid player name, **Then** the system rejects the input, keeps chain and step count unchanged, and prompts correction.
3. **Given** an active attempt, **When** the player exits using the provided exit mechanism, **Then** the attempt ends without completion confirmation and the player is returned to the appropriate prior state.

### Edge Cases

- A valid random player pair is selected but no confirmable connection exists; the system must reject the pair and prompt retry instead of starting the attempt.
- If random pair generation fails repeatedly, the system must stop after three automatic retries and present a stable failure state with a manual retry action.
- If startup generation or validation exceeds 15 seconds, the system must fail startup gracefully and present retry flow instead of hanging.
- If player-recognition or teammate-validation dependencies are temporarily unavailable during an active attempt, the system must reject that submission with a temporary-unavailable message, keep progress unchanged, and provide retry guidance.
- Rejected submissions (invalid teammate or unrecognized player) must not appear in the displayed chain.
- Rejected submissions must not increase step count.
- Submissions that repeat any player already present in the current attempt chain must be rejected and must not alter progress.
- If the player submits the End Player at the earliest possible point, the system must complete immediately and still show final metrics.
- If the player exits immediately after starting, no completion state or result metrics should be shown.
- If the player attempts a new submission after completion, the system must reject the submission and preserve the completed result state.

## Requirements *(mandatory)*

### Assumptions

- Single-Player Practice is available to any site visitor without requiring account registration.
- The system can validate player recognition and teammate relationships from authoritative NHL data available to the product.
- The known shortest-path length for a generated Start/End pair is available by the time results are shown.
- Practice attempt history is session-scoped and is not retained after the session ends.
- Challenge startup generation and validation must complete within 15 seconds or transition to graceful failure with retry.

### Functional Requirements

- **FR-001**: The system MUST allow a user to start a Single-Player Practice attempt from the landing experience.
- **FR-002**: When a practice attempt starts, the system MUST present one random Start Player and one random End Player to the user.
- **FR-003**: The system MUST only start a practice attempt when the selected Start/End pair has a confirmable connection path.
- **FR-004**: During an active attempt, the system MUST accept a submission only when the submitted player is recognized and is a valid teammate of the current player.
- **FR-005**: For each accepted submission, the system MUST append the player to the visible chain in order, update the current player, and increment step count by exactly one.
- **FR-006**: When a submission is rejected, the system MUST keep current player, chain, and step count unchanged.
- **FR-007**: The system MUST return an `invalid_connection` rejection when the submitted player is recognized but not a valid teammate of the current player, and the rejection message MUST satisfy FR-008a.
- **FR-008**: The system MUST return an `unrecognized_player` rejection when the submitted player cannot be identified as a valid NHL player, and the rejection message MUST satisfy FR-008a.
- **FR-008a**: Every rejection message MUST include (a) rejection reason category, (b) immediate corrective next step, and (c) explicit confirmation that current progress is unchanged.
- **FR-009**: The system MUST complete the attempt when the accepted submission matches the End Player.
- **FR-010**: Upon completion, the system MUST display the user’s total step count and the known shortest-path length for the Start/End pair.
- **FR-011**: After completion, the system MUST prevent additional submissions for that completed attempt.
- **FR-012**: The system MUST allow the user to cancel or exit an active practice attempt, ending it without completion confirmation.
- **FR-013**: If challenge generation fails, the system MUST automatically retry generation up to three times, then inform the user and offer a manual retry action without starting a broken attempt.
- **FR-014**: The system MUST keep single-player practice progress and outcomes only for the active session and MUST discard that attempt history when the session ends.
- **FR-015**: The system MUST NOT display the known shortest-path length during an active attempt and MUST reveal it only after successful completion.
- **FR-016**: The system MUST reject any submission that repeats a player already present in the current attempt chain and MUST keep current player, chain, and step count unchanged for that rejection.
- **FR-017**: During challenge startup, if generation/validation exceeds 15 seconds, the system MUST fail startup gracefully and present retry flow without starting an active attempt.
- **FR-018**: During an active attempt, the in-progress display MUST include Start Player, End Player, current player, accepted chain sequence, and current step count.
- **FR-019**: If a player exits after completion, the system MUST preserve completed status and previously shown completion metrics and MUST NOT convert the attempt to abandoned.
- **FR-020**: If submission-time player-recognition or teammate-validation dependencies are unavailable, the system MUST reject the submission as temporarily unavailable, keep current player/chain/step count unchanged, and provide retry guidance.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve separation between user interface behavior, session orchestration, and gameplay validation responsibilities.
- **CR-002 (Data Boundaries)**: The feature MUST use established data ownership boundaries where identity/profile ownership remains in SQLite scope and NHL relationship validation remains in Neo4j scope.
- **CR-003 (Security)**: The feature MUST explicitly support guest-user access behavior and prevent unauthorized access to registered-user profile data during practice play.
- **CR-004 (Real-Time Integrity)**: The feature MUST ensure single-player submission outcomes are authoritative and consistent per attempt state, including rejection behavior and completion finality.
- **CR-005 (Testing and CI)**: The feature MUST define automated acceptance coverage for start flow, valid progression, invalid submissions, completion metrics, and exit behavior before merge.
- **CR-006 (Traceability)**: The feature MUST map to `UCs/UC-30.md` and `ATs/AT-30.md` with explicit coverage of all listed acceptance scenarios.
- **CR-007 (Documentation)**: The feature MUST update user-facing gameplay guidance for starting practice, submitting connections, understanding rejection messages, and interpreting completion metrics.

### Key Entities *(include if feature involves data)*

- **Practice Challenge**: A generated single-player puzzle containing Start Player, End Player, and a confirmable shortest-path length reference.
- **Practice Attempt**: A user’s in-progress or completed interaction with one Practice Challenge, including status (active/completed/abandoned), current player, total accepted steps, and session-scoped lifetime.
- **Connection Submission**: A single player input evaluated against the current player, with outcome (accepted/rejected) and reason when rejected.
- **Connection Chain**: Ordered sequence of accepted submissions from Start Player toward End Player shown to the user as progress.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a 30-day measurement window with at least 500 practice-start attempts, at least 99% of attempts either start with a valid Start/End pair or end in an explicit non-broken retry state.
- **SC-002**: In a test set of at least 100 startup timeout simulations (>15 seconds), 100% return graceful timeout/retry outcomes and 0% create active attempts.
- **SC-003**: In a test set of at least 300 accepted submissions, 100% update current player, chain order, and step count exactly once per accepted submission.
- **SC-004**: In a test set of at least 300 rejected submissions (invalid, non-teammate, repeated, dependency-unavailable), 100% preserve current player, chain, and step count and include all required rejection message components.
- **SC-005**: In a moderated usability run with at least 20 first-time players, at least 95% complete one full task (start challenge then either reach End Player or intentionally exit) without facilitator assistance.
- **SC-006**: In a test set of at least 200 completed attempts, 100% display both player step count and known shortest-path length only after completion and before any new challenge start.
- **SC-007**: In a test set of at least 300 submission outcomes during normal operation, at least 95% of outcomes are shown to players within 2 seconds of submission.
