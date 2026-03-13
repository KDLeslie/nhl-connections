# Feature Specification: Unlimited Guesses Within Turn Timer

**Feature Branch**: `007-unlimited-turn-guesses`  
**Created**: 2026-03-10  
**Status**: Draft  
**Input**: User description: "Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-07."

## Clarifications

### Session 2026-03-10

- Q: Should the �validating�� indicator appear at 500 ms as written, or use a different threshold? ? A: Keep 500 ms

### Session 2026-03-12

- Q: Are observability requirements for rate limiting and validation-delay behavior in scope for this feature? ? A: Yes, include explicit operational monitoring requirements.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Unlimited Guesses During Turn (Priority: P1)

A player wants to submit multiple candidate names during their turn without being eliminated for invalid guesses, until the turn timer expires or a valid submission is accepted.

**Why this priority**: This defines core turn behavior and directly affects fairness and gameplay flow for every turn.

**Independent Test**: Can be fully tested by submitting multiple invalid guesses within a single turn, observing rejection feedback and timer continuity, and confirming a valid guess ends the turn before expiry.

**Acceptance Scenarios**:

1. **Given** the player�s turn is active and the timer is running, **When** the player submits multiple invalid guesses, **Then** each invalid guess is rejected with a reason while the timer continues and the player remains on turn.
2. **Given** the player submits a valid guess before timer expiry, **When** validation succeeds, **Then** the move is committed once, the turn ends immediately, and the next player�s timer starts.
3. **Given** validation is slow, **When** the player submits a guess, **Then** the system shows a �validating� indicator after 500 ms while the timer continues unless configured otherwise.
4. **Given** the player exceeds the submission rate limit, **When** rapid guesses occur, **Then** the system blocks further submissions for a short cooldown while the timer continues and provides a rate-limit message.
5. **Given** the player repeats the same invalid guess, **When** the repeated guess is submitted, **Then** the system may suppress repeated full-screen errors and show a compact warning while keeping the player on turn.
6. **Given** a valid submission arrives at the exact timer expiry boundary, **When** server timestamps are compared, **Then** the server timestamp ordering deterministically decides accept vs timeout loss.

### Edge Cases

- Multiple invalid guesses do not eliminate the player before timer expiry.
- Validation responses that arrive after timer expiry are ignored if the server timestamp is at or after expiry.
- Cooldown expires while timer is still running, allowing additional submissions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow multiple submissions during the active turn without eliminating the player for invalid guesses.
- **FR-002**: System MUST keep the turn timer running during invalid guesses and validation delays unless explicitly configured otherwise.
- **FR-003**: System MUST show a �validating� indicator when validation response time exceeds 500 ms, without pausing the timer.
- **FR-004**: System MUST reject invalid guesses with a clear reason and keep the player on turn. A clear reason includes a category (e.g., invalid teammate, duplicate, invalid format) and a user-facing detail message.
- **FR-005**: System MUST accept a valid guess before timer expiry, commit the move once, and end the turn immediately.
- **FR-006**: System MUST apply rate limiting after more than 5 submissions within 3 seconds, enforcing a 2-second cooldown while the timer continues.
- **FR-007**: System MUST handle repeated identical invalid guesses by suppressing repeated full-screen errors after the first occurrence and showing a compact warning instead. Compact warnings are non-blocking, appear inline or as a small banner, and include the reason category without interrupting input.
- **FR-008**: System MUST resolve near-expiry submissions using authoritative server timestamps. Accept if serverTimestamp < expiresAt; reject if serverTimestamp >= expiresAt.
- **FR-009**: System MUST record and expose operational observability signals for (a) validation delays exceeding 500 ms and (b) rate-limit cooldown activations, including per-match counts and timestamps, so operators can diagnose timer-integrity and anti-spam behavior.

### Acceptance Criteria Mapping

- **FR-001**: AT-07-01
- **FR-002**: AT-07-01, AT-07-03
- **FR-003**: AT-07-03
- **FR-004**: AT-07-01
- **FR-005**: AT-07-02
- **FR-006**: AT-07-04
- **FR-007**: AT-07-05
- **FR-008**: AT-07-06
- **FR-009**: AT-07-03, AT-07-04

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths for turn timer, validation feedback, and submission flow.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/profile/leaderboards) and Neo4j (NHL graph + validation logic). Turn attempts and timer state are session-domain runtime data.
- **CR-003 (Security)**: Feature MUST define authentication requirements and RBAC access. `guest_user` and `registered_user` can submit guesses; `admin` access follows the same rules for live play. Session credentials MUST be validated for submissions.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative validation ordering and timer-expiry rules for submissions.
- **CR-005 (Testing and CI)**: Feature MUST define automated tests for invalid-guess continuity, valid-guess completion, slow validation, rate limiting, repeated invalid guesses, and near-expiry resolution. CI must run required tests and block merge on failures.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/UC-07.md`, `SCs/SC-07.md`, and acceptance tests in `ATs/AT-07.md`.
- **CR-007 (Documentation)**: Feature MUST identify updates for user-facing timer/validation messages and Storybook coverage for changed frontend components.

### Key Entities *(include if feature involves data)*

- **TurnAttempt**: A single guess submission during an active turn, with input text and timestamps.
- **RateLimitState**: Tracks submission counts within the current window and cooldown expiry.
- **ValidationFeedback**: The rejection reason, validating indicator, or compact warning shown to the player.
- **TimerState**: Current turn timer countdown and expiry timestamp.

## Assumptions

- Turn timer is server-authoritative and visible to the player.
- Rate limit thresholds apply per player per turn.
- Validation indicator does not pause the timer.

## Dependencies

- Validation service for teammate checks (UC-11).
- Timer service provides authoritative expiry timestamps.
- Realtime server broadcasts timer and validation updates.
- Operational monitoring services can ingest validation-delay and rate-limit observability signals.

## Out of Scope

- Changing elimination rules beyond UC-10.
- Changing matchmaking or lobby behavior.
- Changing teammate validation rules (handled in UC-06/UC-11).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of invalid guesses receive a rejection reason within 1 second while the timer continues.
- **SC-002**: At least 95% of valid guesses commit and end the turn within 2 seconds of submission.
- **SC-003**: Rate limiting blocks >99% of submissions that exceed the configured threshold during cooldown.
- **SC-004**: 100% of near-expiry decisions are resolved deterministically by server timestamp ordering.
- **SC-005**: At least 99% of validation delays over 500 ms and rate-limit cooldown activations generate observable operational records within 5 seconds of occurrence.
