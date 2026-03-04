# Feature Specification: Prevent Duplicate Player Submissions

**Feature Branch**: `045-prevent-duplicate-submissions`  
**Created**: 2026-03-03  
**Status**: Draft  
**Input**: User description: "UC-45 Prevent Duplicate Player Submissions"

## Clarifications

### Session 2026-03-03

- Q: What identity rule defines a duplicate player submission? → A: Duplicate checks use canonical player identity from validation results, so name-format variations count as the same player.
- Q: In multiplayer matches, should duplicate checks be shared across participants or tracked per participant? → A: Duplicate checks are match-wide in multiplayer using one shared used-player pool.
- Q: How should near-simultaneous same-player submissions from different participants be resolved? → A: First accepted submission reserves the player; later submission is rejected as duplicate.
- Q: What should happen when duplicate-check data is unavailable during submission? → A: Fail closed by rejecting the submission immediately with temporary-unavailable messaging and manual retry.
- Q: What latency target should apply to duplicate-rejection feedback? → A: Duplicate-rejection feedback appears in under 100 ms after finalized submission.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reject Duplicate Submissions (Priority: P1)

As a player in an active game, I want duplicate player submissions to be rejected immediately so I cannot reuse players and gain an unfair advantage.

**Why this priority**: Preventing duplicate reuse is the core fairness rule and the primary value of this feature.

**Independent Test**: Can be fully tested by submitting a previously used player during an active session and confirming rejection, clear feedback, and no game-state advancement.

**Acceptance Scenarios**:

1. **Given** an active game session where player P is already recorded as used, **When** the player submits P again, **Then** the system rejects the submission and states that duplicate players are not allowed.
2. **Given** a rejected duplicate submission, **When** the player reviews the game state, **Then** turn progression, chain/progress display, and current player context remain unchanged.

---

### User Story 2 - Accept Valid Non-Duplicate Moves (Priority: P2)

As a player, I want non-duplicate submissions to continue through normal gameplay so duplicate prevention does not block valid moves.

**Why this priority**: The rule must preserve normal game flow for valid inputs, not just reject invalid ones.

**Independent Test**: Can be fully tested by submitting an unused, otherwise valid player and confirming acceptance and expected progression.

**Acceptance Scenarios**:

1. **Given** an active game session where player Q has not been used and Q meets current move rules, **When** the player submits Q, **Then** the submission is accepted and game progression advances normally.

---

### User Story 3 - Handle Cancel and Temporary Check Failure Safely (Priority: P3)

As a player, I want cancellations and temporary duplicate-check failures handled clearly so the game remains stable and predictable.

**Why this priority**: Extension paths must avoid state corruption and confusion during exceptional conditions.

**Independent Test**: Can be tested by canceling a pending submission and by simulating duplicate-record unavailability, then verifying rejection/cancel behavior and unchanged game state.

**Acceptance Scenarios**:

1. **Given** a player has started but not finalized a submission, **When** the player cancels, **Then** the attempt ends without duplicate validation and without any game-state change.
2. **Given** duplicate-check records are temporarily unavailable during an active session, **When** the player submits a player, **Then** the system rejects the submission, informs the player duplicate checking is temporarily unavailable, and does not advance game state.

### Edge Cases

- The same player is submitted again after multiple other accepted moves in the same session; it is still rejected as a duplicate.
- A player repeatedly submits the same duplicate value; each attempt is rejected and leaves state unchanged.
- A canceled submission is immediately followed by a new submission; only the new finalized submission is evaluated.
- The duplicate-check record is unavailable for one attempt and becomes available on the next; the first is rejected safely and the next follows normal rules.
- Input formatting variation (such as letter case or extra spaces) does not allow bypassing the duplicate rule for the same player identity.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST evaluate every finalized player submission against the set of players already used in the current game session.
- **FR-002**: The system MUST reject a submission identified as already used in the current game session.
- **FR-003**: For every duplicate rejection, the system MUST present a clear message that duplicates are not allowed and instruct the player to submit a different player.
- **FR-003a**: Duplicate-rejection guidance MUST include all of the following in one player-facing message: rejection reason (duplicate player), immediate next step (submit a different player), and state expectation (match progress unchanged).
- **FR-004**: Rejected duplicate submissions MUST NOT advance turn ownership, current-player reference, chain/progress state, score state, or any visible gameplay progression indicators.
- **FR-005**: A non-duplicate submission that satisfies other gameplay rules MUST continue through normal acceptance flow.
- **FR-006**: Each accepted submission MUST be added to the session’s used-player record before the next submission is evaluated.
- **FR-007**: If the used-player record is temporarily unavailable, the system MUST classify the submission as a duplicate-check-unavailable condition and route it to the fail-closed policy in FR-014.
- **FR-008**: When duplicate checking is temporarily unavailable, the system MUST remain stable and preserve the existing game state without crash or forced session reset.
- **FR-009**: If the player cancels before final submission, the system MUST end the attempt without duplicate validation and without duplicate-related error messaging.
- **FR-010**: Duplicate detection MUST remain effective across multiple turns and moves within the same active session until the session ends.
- **FR-011**: Duplicate detection MUST use canonical player identity from the validated player record, not raw submitted text alone.
- **FR-012**: In multiplayer sessions, duplicate detection MUST evaluate against a single match-wide used-player pool shared by all participants.
- **FR-013**: If near-simultaneous submissions target the same currently unused player in the same multiplayer match, the first accepted submission MUST reserve that player and any later competing submission MUST be rejected as duplicate.
- **FR-014**: When duplicate-check data is unavailable, the system MUST fail closed by rejecting the submission immediately, showing temporary-unavailable guidance, and allowing manual retry.
- **FR-015**: "First accepted" conflict resolution MUST be deterministic: precedence is the earliest server acceptance timestamp; if competing submissions share the same timestamp granularity, the submission with lexicographically smaller `submissionId` wins and the others are rejected as duplicate.
- **FR-016**: Temporary-unavailable guidance MUST include all of the following in one player-facing message: reason (duplicate checking temporarily unavailable), immediate next step (retry now), and state expectation (match progress unchanged).

### Requirement Dependencies

- **D-001**: Canonical player identity resolution service availability is a required dependency for duplicate determination in FR-011 through FR-015.
- **D-002**: Session-scoped used-player record availability is a required dependency for FR-001, FR-006, FR-007, and FR-014 outcomes.
- **D-003**: When D-001 or D-002 is unavailable, FR-014 fail-closed behavior is the mandated fallback policy.

### Non-Functional Requirements

- **NFR-001 (Duplicate Feedback Latency)**: In normal operation, duplicate-rejection feedback MUST be visible to the submitting player in under 100 milliseconds after finalized submission.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve existing frontend/backend gameplay boundaries and identify impacted paths during implementation planning.
- **CR-002 (Data Boundaries)**: The feature MUST preserve current data ownership boundaries: account/profile ownership remains unchanged, and gameplay validation ownership remains unchanged.
- **CR-003 (Security)**: The feature MUST enforce session-scoped validation so duplicate checks and rejection outcomes are applied only within the player’s active authorized game session.
- **CR-004 (Real-Time Integrity)**: In multiplayer contexts, duplicate rejection outcomes and unchanged-state behavior MUST remain authoritative and consistent for all participants.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include duplicate rejection, non-duplicate acceptance, cancellation behavior, and duplicate-record unavailability behavior before merge.
- **CR-006 (Traceability)**: The feature MUST map user scenarios and requirements to `UCs/UC-45.md`, `SCs/SC-45.md`, and `ATs/AT-45.md`.
- **CR-007 (Documentation)**: User-facing gameplay rule guidance and relevant feature documentation MUST be updated when duplicate-submission behavior or messaging changes.

### Key Entities *(include if feature involves data)*

- **Game Session Used-Player Record**: The authoritative session-scoped set of canonical player identities already accepted in the current game.
- **Submission Attempt**: A player-initiated move candidate with status (canceled, rejected, accepted) used to determine whether duplicate validation should execute.
- **Duplicate Validation Outcome**: The decision artifact for a submission indicating duplicate/non-duplicate/unavailable-check result and player-facing feedback.
- **Game Progress Snapshot**: The current chain/progress/turn context used to confirm rejected or canceled attempts do not alter gameplay state.

### Assumptions

- Duplicate scope is the current active game session (consistent with UC-45 and AT-45).
- In multiplayer sessions, duplicate scope is shared across all participants in the match.
- Duplicate prevention applies consistently across supported match modes within this feature unless a future mode-specific rule supersedes it.
- A submission is considered finalized only when the player confirms submission action; canceled attempts are not finalized.
- Existing gameplay validations continue to run for non-duplicate submissions as part of normal game rules.
- Canonical player identity mapping and session used-player records are operational dependencies; if unavailable, fail-closed behavior in FR-014 applies.

### Traceability Mapping

- **Use Case**: `UCs/UC-45.md` (main success scenario and extensions 1a, 2a)
- **Supporting Scenario**: `SCs/SC-45.md`
- **Acceptance Tests**:
  - Duplicate rejection behavior: `ATs/AT-45.md` (AT-45-01, AT-45-03, AT-45-07)
  - Non-duplicate acceptance behavior: `ATs/AT-45.md` (AT-45-02)
  - Messaging clarity behavior: `ATs/AT-45.md` (AT-45-04)
  - Duplicate-record unavailable behavior: `ATs/AT-45.md` (AT-45-05)
  - Cancel-before-check behavior: `ATs/AT-45.md` (AT-45-06)

### Requirement-to-Validation Traceability

- **FR-001 / FR-002 / FR-006** -> AT-45-01, AT-45-02, AT-45-07; SC-001, SC-003
- **FR-003 / FR-003a / FR-016** -> AT-45-04, AT-45-05; SC-002
- **FR-004 / FR-008 / FR-009** -> AT-45-01, AT-45-03, AT-45-05, AT-45-06; SC-001, SC-004, SC-005
- **FR-007 / FR-014** -> AT-45-05; SC-004
- **FR-010 / FR-011 / FR-012** -> AT-45-01, AT-45-07; SC-001
- **FR-013 / FR-015** -> AT-45-07 plus multiplayer race-condition acceptance coverage extension for UC-45; SC-001
- **NFR-001 / SC-006** -> performance verification scenario from `quickstart.md` step 11 with explicit timing measurement basis

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of duplicate submissions in an active session are rejected and do not advance game progression state.
- **SC-002**: In acceptance testing, 100% of duplicate rejections display player-facing text that both states duplicates are not allowed and instructs submitting a different player.
- **SC-003**: In acceptance testing, 100% of non-duplicate valid submissions are accepted and advance gameplay normally.
- **SC-004**: In acceptance testing, 100% of duplicate-record unavailability events result in safe rejection with temporary-unavailability messaging and no state corruption.
- **SC-005**: In acceptance testing, 100% of canceled pre-submit attempts exit without duplicate validation, without duplicate-related error message display, and without game-state change.
- **SC-006**: In performance verification for normal operation, at least 95% of duplicate rejections display player-facing feedback in under 100 milliseconds after finalized submission, measured across at least 200 duplicate-rejection events with timing taken from finalized submit receipt to first visible rejection feedback.
