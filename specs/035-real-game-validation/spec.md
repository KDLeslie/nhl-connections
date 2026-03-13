# Feature Specification: Validate Real NHL Connections

**Feature Branch**: `035-real-game-validation`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-35 from the UCs, SCs, and ATs artifacts for validating teammate connections using real NHL games, following the existing spec format and keeping this iteration scoped to UC-35 only."

## Clarifications

### Session 2026-03-08

- Q: What counts as qualifying teammate overlap for validation? → A: Both players appeared in the same NHL game for the same team.
- Q: Which NHL game types count for validation? → A: Only regular season and playoff NHL games.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Accept Evidence-Backed Connections (Priority: P1)

As a player in an active match, I want my submitted connection to be accepted only when real NHL game participation proves the two players were teammates so that match outcomes remain trustworthy.

**Why this priority**: Accepting only evidence-backed connections is the core purpose of UC-35 and directly protects gameplay integrity.

**Independent Test**: Start an active game with a player pair that has qualifying NHL teammate overlap, submit the next player in the chain, and verify the connection is accepted only after qualifying evidence is found and recorded, then verify the submitting participant can open the evidence-review view for that accepted move.

**Acceptance Scenarios**:

1. **Given** an active game session and a submitted player pair with qualifying teammate overlap in NHL records, **When** the player submits the next connection, **Then** the system accepts the submission and advances the chain.
2. **Given** an active game session and a submitted player pair requiring verification, **When** the system processes the submission, **Then** it retrieves candidate teammate evidence and checks NHL game records before deciding the outcome.
3. **Given** a valid accepted connection, **When** validation completes, **Then** the system records the accepted team, season, and game type derived from the supporting NHL game records for later audit or explanation.
4. **Given** a submitted player pair with multiple qualifying overlaps, **When** validation completes, **Then** the system may use any qualifying overlap as long as the stored accepted evidence remains one deterministic `team + season + gameType` context derived from real NHL game evidence.

---

### User Story 2 - Reject Unsupported or Unresolved Connections (Priority: P2)

As a player in an active match, I want unsupported or unresolved connection submissions to be rejected clearly so that the game does not advance on incorrect teammate claims.

**Why this priority**: Preventing false positives is essential to fair multiplayer play and is the main protection against invalid chain progression.

**Independent Test**: Submit one player pair with no qualifying teammate overlap and one ambiguous player name that cannot be safely resolved, then verify neither submission advances the chain and each produces clear corrective feedback.

**Acceptance Scenarios**:

1. **Given** an active game session and a submitted player pair with no qualifying teammate overlap, **When** the player submits the connection, **Then** the system rejects the submission and prompts the player to try another name.
2. **Given** a submitted player name matches multiple player identities, **When** normalization and identity resolution yield exactly one conflict-free canonical player identity before validation, **Then** the system continues validation using that resolved identity.
3. **Given** a submitted player name matches multiple player identities and cannot be resolved safely, **When** validation cannot proceed unambiguously, **Then** the system blocks the submission and does not accept or reject it as a valid connection.

---

### User Story 3 - Handle Validation Unavailability Without Corrupting Match Flow (Priority: P3)

As a player in an active match, I want the game to pause connection progression when NHL validation evidence cannot be checked so that temporary data issues do not create incorrect outcomes.

**Why this priority**: Temporary evidence-source outages are less frequent than ordinary validation, but they still need deterministic handling to preserve trust and match stability.

**Independent Test**: Simulate validation-source unavailability during an active match submission and verify the system reports temporary unavailability, blocks progression for that submission, and allows retry after recovery.

**Acceptance Scenarios**:

1. **Given** an active game session and a submitted connection requiring evidence lookup, **When** the NHL validation source is temporarily unavailable, **Then** the system reports temporary validation unavailability and does not advance the chain.
2. **Given** a submission received a temporary validation-unavailable result, **When** the validation source becomes available again, **Then** the player can retry validation without the prior unavailable result being treated as an accepted move.
3. **Given** temporary validation unavailability occurs during a live match, **When** feedback is shown, **Then** the current chain state, active turn ownership, and authoritative timer behavior remain unchanged except for normal ongoing countdown, and no conflicting validation result is presented for the same submission.

### Edge Cases

- A submitted player name matches multiple NHL players with the same or very similar displayed name; the system must avoid using the wrong identity for validation.
- The submitted player pair has shared organizations or league history but no qualifying NHL teammate overlap under the configured rules; the system must reject the connection.
- A submitted player pair appears on the same season roster but never appeared in the same regular season or playoff NHL game for the same team; the system must reject the connection.
- A submitted player pair has overlap only in preseason, minor-league, junior, international, or other non-NHL contexts; the system must reject the connection.
- NHL evidence lookup succeeds but returns multiple valid overlap records; the system must still produce one consistent accepted outcome for the submission.
- NHL evidence lookup returns candidate records, but every candidate is non-qualifying under the accepted teammate rule; the system must treat the submission as unsupported and reject it.
- A player retries the same rejected or unavailable submission repeatedly during the same turn; each response must remain consistent with the underlying evidence state.
- Validation becomes unavailable after submission but before a final result is returned; the system must return the unavailable outcome instead of a partial or assumed decision.
- A valid connection is submitted near turn expiry; the system must never accept it without completed evidence-based validation.

## Requirements *(mandatory)*

### Assumptions

- This feature applies to active multiplayer gameplay where each submitted connection must be validated before the match state advances.
- "Qualifying teammate overlap" means both players appeared in the same regular season or playoff NHL game for the same team, and this rule defines the accepted teammate-validation standard for this feature.
- "Candidate teammate evidence" means a possible overlap record retrieved for evaluation; it becomes qualifying evidence only after NHL game participation records confirm that both players appeared in the same regular season or playoff NHL game for the same team.
- Canonical player identities already exist and can be used to resolve ambiguous displayed names before validation.
- When evidence lookup is temporarily unavailable, the correct default behavior is to block progression for that submission and allow the player to resubmit after recovery; this feature does not require a separate retry-status or retry-window interface.
- Under normal operation, players expect a validation result quickly enough to preserve turn-based flow; for this feature, "quickly" is defined as within 2 seconds for most valid submissions.

### Functional Requirements

- **FR-001**: The system MUST validate each submitted connection against real NHL game participation evidence before accepting it in an active match.
- **FR-001a**: During validation, the system MUST retrieve candidate teammate evidence between the current player and the submitted player before determining the submission outcome.
- **FR-001b**: The system MUST check NHL game records against the retrieved candidate evidence before accepting a submitted connection.
- **FR-002**: The system MUST accept a submitted connection only when qualifying teammate overlap exists between the current player and the submitted player.
- **FR-002a**: For this feature, qualifying teammate overlap MUST mean that both players appeared in the same regular season or playoff NHL game for the same team.
- **FR-002b**: Preseason overlap, roster-only overlap, and non-NHL overlap MUST NOT qualify a submitted connection for acceptance in this feature.
- **FR-003**: When a connection is accepted, the system MUST advance the chain to the accepted player.
- **FR-004**: When a connection is accepted, the system MUST record an evidence reference sufficient to support later audit or player-facing explanation.
- **FR-004a**: Each accepted evidence reference MUST persist one deterministic `team + season + gameType` context derived from the supporting NHL game records used to justify acceptance.
- **FR-004b**: The submitting participant MUST be able to open a player-facing evidence-review view for their own accepted submission and see the recorded team, season, and game type, while `admin` access to evidence references MUST remain limited to approved operational review paths.
- **FR-005**: If no qualifying teammate overlap exists for the submitted player pair, the system MUST reject the submission and keep the chain at its current state.
- **FR-005a**: If candidate teammate evidence is retrieved but all candidates are non-qualifying under the accepted teammate rule, the system MUST treat the submission as having no qualifying evidence.
- **FR-006**: When rejecting a submission for lack of qualifying evidence, the system MUST provide clear invalid-connection feedback and allow the player to submit a different name.
- **FR-006a**: Invalid-connection feedback MUST state that no qualifying NHL teammate overlap was found and MUST tell the player to submit a different player name.
- **FR-007**: If a submitted player name is ambiguous, the system MUST resolve it to a single canonical player identity before final validation.
- **FR-007a**: A submitted player name is safely resolved only when normalization and identity matching produce exactly one conflict-free canonical player identity for the submission context.
- **FR-008**: The system MUST continue validation automatically when ambiguity is resolved to one canonical player identity by the rule in FR-007a.
- **FR-009**: If ambiguity cannot be resolved safely, the system MUST block the submission, avoid advancing the chain, and inform the player that validation cannot continue until the identity is unambiguous.
- **FR-009a**: Ambiguous-identity feedback MUST explain that validation was blocked because no single canonical NHL player identity could be confirmed for the submitted name.
- **FR-010**: If the NHL evidence source is temporarily unavailable during validation, the system MUST report temporary validation unavailability and MUST NOT accept the submission while evidence cannot be checked.
- **FR-010a**: Temporary validation unavailability MUST refer only to recoverable evidence-access failures such as dependency outage, timeout, or read failure, and MUST NOT be used for player-error outcomes.
- **FR-011**: For temporary validation-unavailable outcomes, the system MUST preserve match stability and allow the player to retry once validation access is restored.
- **FR-011a**: For temporary validation-unavailable outcomes, match stability MUST mean the current chain state, active turn ownership, and authoritative validation state remain unchanged for that submission attempt, while the normal turn timer continues under server-authoritative rules.
- **FR-011b**: Retry after recovery MUST be satisfied by allowing the player to submit again after validation access is restored; this feature does not require a separate retry-status or retry-window requirement.
- **FR-012**: The system MUST prevent contradictory outcomes for the same submission attempt; a submission cannot be both accepted and unavailable, or both rejected and accepted.
- **FR-013**: The system MUST apply the same teammate-overlap rules to every submission in the match.
- **FR-014**: In normal operation, for submissions with an available evidence source, the system MUST return an acceptance or rejection outcome within 2 seconds for at least 95% of validation attempts.
- **FR-014a**: For FR-014 and SC-006, timing MUST be measured from authoritative submission receipt to final accepted or rejected validation outcome for attempts where evidence access is available.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping connection validation, identity resolution, and evidence retrieval in backend-owned gameplay services while limiting the frontend to submission and feedback presentation.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing ownership boundaries: identity and account ownership remain unchanged, and NHL graph and validation evidence ownership remain unchanged.
- **CR-003 (Security)**: The feature MUST require an authenticated or valid guest match session before a player can submit a connection, and role permissions MUST continue to prevent access outside the active match context.
- **CR-004 (Real-Time Integrity)**: Multiplayer turn progression and connection acceptance MUST remain server-authoritative, and temporary validation failures MUST not create divergent client views of match state.
- **CR-004a (Real-Time Integrity)**: The authoritative validation result for each submission MUST be delivered to active match participants through the existing real-time match-update flow so clients converge on the same accepted or non-accepted outcome.
- **CR-005 (Testing and CI)**: Automated coverage MUST include evidence-backed acceptance, unsupported-connection rejection, ambiguity resolution or blocking, and temporary validation-unavailable handling before merge.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-35.md` main scenario, `SCs/SC-35.md` main success narrative, and `ATs/AT-35.md` test AT-35-01; User Story 2 maps to `UCs/UC-35.md` extensions 3a and 2a, `SCs/SC-35.md` alternative scenarios 3a and 2a, and `ATs/AT-35.md` tests AT-35-02 and AT-35-03; User Story 3 maps to `UCs/UC-35.md` extension 2b, `SCs/SC-35.md` alternative scenario 2b, and `ATs/AT-35.md` test AT-35-04.
- **CR-007 (Documentation)**: Player-facing validation feedback and internal gameplay documentation MUST describe that accepted connections require real NHL evidence and explain the difference between invalid and temporarily unavailable outcomes.

### Key Entities *(include if feature involves data)*

- **Connection Submission**: A player's attempt to name the next NHL player in the active connection chain.
- **Canonical Player Identity**: The unique player identity used to validate a submitted name when normalization and identity matching produce one conflict-free player record.
- **Validation Evidence Reference**: The stored `team + season + gameType` context derived from NHL game participation evidence that justified an accepted connection.
- **Validation Outcome**: The authoritative result for a submission: accepted, rejected for lack of evidence, blocked for unresolved ambiguity, or temporarily unavailable.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 player submissions with known qualifying teammate overlap, 100% are accepted only when qualifying NHL evidence exists and 100% advance the chain correctly.
- **SC-002**: In acceptance testing of at least 100 player submissions with no qualifying teammate overlap, 100% are rejected and 0% advance the chain.
- **SC-003**: In acceptance testing of at least 50 ambiguous-name submissions, 100% are either resolved before validation or blocked without an incorrect acceptance or rejection.
- **SC-004**: In acceptance testing of at least 50 simulated validation-source outages, 100% return a temporary-unavailable result and 0% produce an accepted move while evidence is unavailable.
- **SC-005**: In audit verification of at least 100 accepted submissions, 100% retain an evidence reference that can be traced back to the acceptance decision.
- **SC-006**: In a test set of at least 300 validation attempts under normal operation with available evidence access, at least 95% return a final accepted or rejected result within 2 seconds.
