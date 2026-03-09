# Feature Specification: Explain Why a Connection Is Valid

**Feature Branch**: `039-explain-valid-connection`  
**Created**: 2026-03-09  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-39 from the UCs, SCs, and ATs artifacts for explaining why a validated connection is valid, following the existing spec format and keeping this iteration scoped to UC-39 only."

## Clarifications

### Session 2026-03-09

- Q: What supporting context must every accepted-connection explanation include? → A: Shared team, season, and game type.
- Q: Who can review additional supporting records for an accepted connection during the live match? → A: All active match participants.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Show a Clear Validity Explanation (Priority: P1)

As a player in an active match, I want an accepted connection to include a clear explanation of why it was valid so that both players can trust the ruling and continue play without dispute.

**Why this priority**: This is the core value of UC-39. Without a clear accepted-connection explanation, the game can still progress, but players lose transparency and confidence in the ruling.

**Independent Test**: Submit a valid connection during an active match, then verify the accepted result shows a human-readable explanation in the turn result and that the same explanation remains available in match history.

**Acceptance Scenarios**:

1. **Given** an active match and a submitted connection that passes teammate validation, **When** the system finalizes the accepted result, **Then** it shows a human-readable explanation of why the connection is valid.
2. **Given** an accepted connection with supporting evidence available, **When** the player reviews the accepted turn result, **Then** the explanation includes the key supporting context needed to understand the ruling.
3. **Given** an accepted connection with a displayed explanation, **When** the player later opens match history, **Then** the same accepted-connection explanation is available for review.
4. **Given** an accepted connection whose explanation has been shown to the players, **When** the accepted result is finalized, **Then** the match proceeds to the next turn using that clarified ruling.

---

### User Story 2 - Show Rejection Feedback Instead of a Validity Explanation (Priority: P2)

As a player whose submitted connection is rejected, I want to see why it was rejected instead of seeing a misleading accepted-connection explanation so that I can understand the outcome and try a different move.

**Why this priority**: Clear rejection behavior prevents the feature from confusing invalid outcomes with accepted ones and keeps the game fair.

**Independent Test**: Submit an invalid connection during an active match and verify the move is rejected with an invalid-reason message and no accepted-connection explanation is shown.

**Acceptance Scenarios**:

1. **Given** an active match and a submitted connection that fails teammate validation, **When** the system returns the result, **Then** it rejects the move and shows why the connection is invalid.
2. **Given** a rejected connection, **When** the result is shown to players, **Then** no accepted-connection explanation is displayed for that move.

---

### User Story 3 - Review Additional Supporting Records (Priority: P3)

As a player reviewing an accepted connection with more than one valid justification, I want one primary explanation by default and access to additional supporting records on demand so that the result stays clear without overwhelming the live match view.

**Why this priority**: This extends the base explanation flow for more complex but still common validation cases where multiple valid records support the same accepted move.

**Independent Test**: Submit a connection with multiple valid supporting records, verify the default result shows one primary explanation, and verify all active match participants can review the additional supporting records without changing the accepted outcome.

**Acceptance Scenarios**:

1. **Given** an accepted connection with multiple valid supporting records, **When** the result is first shown, **Then** the system displays one primary explanation by default.
2. **Given** an accepted connection with multiple valid supporting records, **When** any active match participant asks to inspect more detail during the live match, **Then** the system makes the additional supporting records available for review.

---

### User Story 4 - Stay Transparent When Explanation Retrieval Fails (Priority: P4)

As a player in an active match, I want an honest warning when the game accepts my move but cannot retrieve the explanation details afterward so that I understand the move was accepted while also knowing the explanation is temporarily incomplete.

**Why this priority**: This is less common than the normal explanation path, but it is necessary to preserve trust when explanation retrieval fails after an otherwise valid ruling.

**Independent Test**: Simulate a post-validation explanation-retrieval failure for a valid move and verify the move remains accepted, a transparency warning is shown, the issue is logged for correction, and match progression remains stable.

**Acceptance Scenarios**:

1. **Given** an active match and a submitted connection that has already been validated as valid, **When** explanation retrieval fails afterward, **Then** the move remains accepted and the system shows a temporary transparency warning.
2. **Given** a post-validation explanation-retrieval failure, **When** the match continues, **Then** the accepted outcome and match progression remain unchanged while the issue is recorded for correction.

### Edge Cases

- A valid connection has supporting evidence, but the explanation text cannot be assembled into a readable statement; the system must show a transparency warning rather than misleading or partial certainty.
- A valid connection has multiple supporting records that differ in team, season, or game type; the system must keep one primary explanation consistent across live view and history while still allowing review of the others.
- A player opens match history after reconnecting or several turns later; the explanation shown there must remain consistent with the accepted result that was originally presented.
- An invalid connection and a valid connection explanation become available at nearly the same time due to timing issues; the system must present only one authoritative outcome for that submission.
- A valid connection is accepted near turn expiry; explanation display must not reverse or cast doubt on the authoritative accepted outcome.
- Additional supporting records do not exist for an accepted connection; the system must avoid implying there is more evidence to inspect.

## Requirements *(mandatory)*

### Assumptions

- This feature applies only after a submitted connection has been evaluated by the authoritative teammate-validation flow during an active multiplayer match.
- A validity explanation is a player-facing, human-readable statement derived from stored supporting evidence for an accepted connection.
- A supporting evidence record is the underlying accepted teammate-evidence record, while a supporting record view is the player-reviewable explanation rendering of that evidence for the accepted move.
- The explanation should be concise enough for live match play while still naming the shared team, season, and game type behind the acceptance decision.
- The same explanation shown at acceptance time should remain reviewable in match history so later disputes can reference the same accepted rationale.
- When multiple supporting records exist, one primary explanation is sufficient for the default match view as long as additional supporting records can still be reviewed on demand.
- If explanation retrieval fails after validation succeeds, the correct default is to keep the accepted move authoritative, disclose that explanation details are temporarily unavailable, and record the issue for follow-up.
- Under normal operation, players expect accepted-connection explanations to appear quickly enough that the ruling is understood before the next move; for this feature, "quickly enough" is defined as within 1 second for most accepted connections.
- For this feature, `explanation incomplete` means the accepted move can still surface a partial explanation context with one or more required fields missing, while `explanation unavailable` means no complete player-facing explanation text can be produced after the move has already been accepted.

### Functional Requirements

- **FR-001**: The system MUST provide a human-readable explanation whenever a submitted connection is accepted as valid.
- **FR-001a**: The accepted-connection explanation MUST be derived from supporting evidence for the accepted move rather than from an unverified or generic success message.
- **FR-001b**: After a move is accepted, the system MUST retrieve the supporting evidence record used for the accepted outcome before publishing the accepted-connection explanation.
- **FR-001c**: The system MUST format the accepted-connection explanation from the retrieved supporting evidence record before displaying it live or storing it for history review.
- **FR-002**: The system MUST present the accepted-connection explanation in the live turn result view.
- **FR-003**: The system MUST preserve the accepted-connection explanation so that it can be reviewed later in match history for the same move.
- **FR-004**: The accepted-connection explanation MUST include the key supporting context needed for players to understand why the move was accepted.
- **FR-004a**: For this feature, key supporting context MUST identify the shared team, season, and game type that justify the accepted move and MUST do so in player-facing language.
- **FR-004b**: If one of the required explanation fields is unavailable after the move has been accepted, the system MUST follow the explanation-retrieval failure behavior defined in FR-009 through FR-011 rather than omitting the missing field silently.
- **FR-004c**: For an incomplete explanation, the transparency warning MUST identify which required explanation fields are unavailable; for an unavailable explanation, the transparency warning MUST state that the accepted move remains valid but detailed explanation text could not be produced.
- **FR-005**: If a submitted connection is invalid, the system MUST show invalid-reason feedback instead of an accepted-connection explanation.
- **FR-006**: The system MUST NOT display a validity explanation for any rejected move.
- **FR-007**: If more than one valid supporting record exists for an accepted connection, the system MUST show one primary explanation by default.
- **FR-008**: If more than one valid supporting record exists for an accepted connection, the system MUST allow players to review additional supporting records without changing the accepted outcome.
- **FR-008a**: Additional supporting records shown for an accepted connection MUST be consistent with the same accepted move as the primary explanation.
- **FR-008b**: During the live match, all active match participants MUST be able to review the additional supporting records for an accepted connection.
- **FR-008c**: If no additional supporting records exist for an accepted connection, the system MUST either omit the supporting-record review affordance or return an explicit empty result without implying hidden evidence exists.
- **FR-008d**: Reviewing additional supporting records MUST NOT trigger revalidation, reverse the accepted ruling, or delay normal turn progression.
- **FR-009**: If explanation retrieval fails after the connection has already been validated as valid, the system MUST keep the move accepted.
- **FR-010**: If explanation retrieval fails after validation, the system MUST show a temporary transparency warning stating that the move was accepted but the explanation details are currently unavailable.
- **FR-011**: If explanation retrieval fails after validation, the system MUST record the issue for correction without blocking match continuation.
- **FR-012**: The system MUST preserve a single authoritative outcome for each submission attempt so a move cannot be shown as both accepted and rejected, or both accepted with explanation and rejected for the same attempt.
- **FR-013**: The explanation shown in match history for an accepted move MUST match the explanation context that was presented when the move was accepted, unless a separate correction workflow is explicitly defined elsewhere.
- **FR-013a**: If the live accepted result included a transparency warning, the same warning context MUST remain available in match history for that accepted move.
- **FR-014**: Under normal operation when supporting evidence is available, the system MUST present the accepted-connection explanation quickly enough for players to understand the ruling before continuing play.
- **FR-014a**: For FR-014, "quickly enough" MUST mean that at least 95% of accepted connections show their explanation within 1 second after the accepted result is finalized.
- **FR-014b**: Under normal operation, retrieval of additional supporting records and historical explanation review MUST return within 1 second for at least 95% of requests scoped to accepted connections with stored explanation snapshots.
- **FR-015**: After showing the explanation for an accepted connection, the system MUST preserve normal authoritative progression into the next turn using that accepted result.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping accepted-connection explanation generation, supporting-record selection, and issue recording in backend-owned gameplay services while limiting the frontend to rendering live and historical explanation views.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing ownership boundaries: identity, profile, and social data remain outside this feature's scope, while NHL relationship evidence and explanation-supporting records remain within the gameplay validation data domain.
- **CR-003 (Security)**: The feature MUST require a valid active match context before live explanation data is shown, MUST allow all active match participants to review live additional supporting records for accepted connections in their match, MUST restrict historical explanation review to authorized match participants or approved `admin` review paths, and MUST preserve role boundaries for `admin`, `registered_user`, and `guest_user`.
- **CR-004 (Real-Time Integrity)**: Accepted or rejected submission outcomes MUST remain server-authoritative, and explanation display MUST not alter turn ownership, timer behavior, or the final ruling for a submission.
- **CR-004a (Real-Time Integrity)**: When an accepted explanation is available, all active match participants MUST receive the same authoritative explanation context for that accepted move through the existing match-update flow.
- **CR-005 (Testing and CI)**: Automated coverage MUST include accepted-connection explanation display, invalid-submission rejection messaging, multiple-supporting-record review, and post-validation explanation-failure handling before merge; contract coverage MUST be added if match-result or history interfaces change.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-39.md` main success scenario, `SCs/SC-39.md` main success scenario narrative, and `ATs/AT-39.md` test AT-39-01; User Story 2 maps to `UCs/UC-39.md` extension 2a, `SCs/SC-39.md` alternative scenario 2a, and `ATs/AT-39.md` test AT-39-02; User Story 3 maps to `UCs/UC-39.md` extension 3a, `SCs/SC-39.md` alternative scenario 3a, and `ATs/AT-39.md` test AT-39-03; User Story 4 maps to `UCs/UC-39.md` extension 3b, `SCs/SC-39.md` alternative scenario 3b, and `ATs/AT-39.md` test AT-39-04.
- **CR-007 (Documentation)**: Player-facing gameplay guidance and any changed explanation-display components MUST document what the accepted explanation means, how additional supporting records are accessed, and how transparency warnings differ from invalid-move feedback; Storybook coverage is required for changed frontend explanation components.

### Key Entities *(include if feature involves data)*

- **Accepted Connection Explanation**: The player-facing explanation shown when a submitted move is accepted, describing why the connection is valid.
- **Accepted Connection Explanation Snapshot**: The authoritative stored explanation snapshot shown when a submitted move is accepted and replayed later in match history.
- **Supporting Evidence Record**: The stored teammate-evidence record that justifies an accepted connection and is used to generate the accepted explanation snapshot.
- **Supporting Record View**: A player-reviewable rendering of a supporting evidence record for the accepted move, including the primary explanation or any additional supporting records.
- **Explanation Context**: The shared team, season, and game type shown to players as the primary reason an accepted connection is valid.
- **Explanation Warning**: The transparency message shown when a move remains accepted but explanation details cannot be retrieved after validation.
- **Match History Explanation Entry**: The stored explanation context attached to an accepted move so the same rationale can be reviewed later.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 valid submitted connections with available supporting evidence, 100% show a human-readable explanation in the live turn result after acceptance.
- **SC-002**: In acceptance testing of at least 100 reviewed accepted moves, 100% show explanation context in match history that matches the explanation shown when the move was accepted.
- **SC-003**: In acceptance testing of at least 100 invalid submitted connections, 100% show rejection feedback and 0% display an accepted-connection explanation.
- **SC-004**: In acceptance testing of at least 50 accepted moves with multiple valid supporting records, 100% show one primary explanation by default and 100% allow review of additional supporting records without changing the ruling.
- **SC-005**: In acceptance testing of at least 50 simulated post-validation explanation-retrieval failures, 100% keep the move accepted, 100% show a transparency warning, and 0% block match continuation because of the missing explanation details.
- **SC-006**: In a representative test set of at least 300 accepted connections under normal operation with supporting evidence available, at least 95% display their explanation within 1 second after acceptance is finalized.
- **SC-007**: In a representative test set of at least 200 additional-supporting-record and history-review requests under normal operation for accepted connections with stored explanation snapshots, at least 95% return within 1 second.
