# Feature Specification: Display Connection Metadata

**Feature Branch**: `036-display-connection-metadata`  
**Created**: 2026-03-09  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-36 from the UCs, SCs, and ATs artifacts for displaying connection metadata during validated teammate links, following the existing spec format and keeping this iteration scoped to UC-36 only."

## Clarifications

### Session 2026-03-09

- Q: Who should see live accepted-connection metadata during the match? → A: All active match participants.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Show Why a Connection Was Accepted (Priority: P1)

As a player in an active match, I want each accepted teammate link to show its team, season, and game type so that I can understand why the game accepted the connection.

**Why this priority**: Transparent metadata at the moment of validation is the core value of UC-36 and is required for players to trust accepted links.

**Independent Test**: Complete a turn with a valid connection whose supporting evidence includes team, season, and game type, then verify the turn result shows all three metadata values and that the same values are saved with the accepted move.

**Acceptance Scenarios**:

1. **Given** an active match and a submitted connection with complete supporting metadata, **When** the connection is validated and accepted, **Then** the turn result shows the accepted connection with team, season, and game type.
2. **Given** an active match and a submitted connection awaiting resolution, **When** the system validates the step, selects supporting teammate evidence, and retrieves the evidence metadata, **Then** it uses that metadata to present the accepted turn result.
3. **Given** an accepted connection with displayed metadata, **When** the turn result is recorded, **Then** the system stores the same displayed metadata with the accepted move for later review.

---

### User Story 2 - Inspect Other Valid Contexts (Priority: P2)

As a player reviewing an accepted connection, I want to inspect other valid team-season contexts when more than one exists so that the game stays transparent without overcrowding the default result view.

**Why this priority**: Multiple valid evidence records are less common than the primary metadata display, but players still need visibility into alternate valid contexts when they exist.

**Independent Test**: Submit a valid connection backed by multiple evidence records, verify the default turn result shows one primary context, and verify that additional valid contexts can be reviewed without changing the accepted outcome.

**Acceptance Scenarios**:

1. **Given** an accepted connection with multiple valid evidence records, **When** the turn result is displayed, **Then** the system shows one primary metadata record in the default view.
2. **Given** an accepted connection with multiple valid evidence records, **When** the player asks to inspect more detail, **Then** the system presents the additional valid contexts for that same accepted connection.

---

### User Story 3 - Receive Honest Feedback When Metadata Is Incomplete (Priority: P3)

As a player, I want the game to tell me when accepted-connection metadata is incomplete so that I am not misled by missing or fabricated context.

**Why this priority**: Incomplete metadata should not block already valid connections, but the presentation must remain honest and auditable.

**Independent Test**: Validate a connection whose selected supporting record is missing one or more required metadata fields, then verify the move remains accepted, a transparency notice is shown, and the record is flagged for review without invented values being displayed.

**Acceptance Scenarios**:

1. **Given** an accepted connection whose selected metadata record is incomplete, **When** the turn result is displayed, **Then** the system shows a transparency notice that the metadata is incomplete.
2. **Given** an accepted connection whose selected metadata record is incomplete, **When** the system processes the accepted result, **Then** it flags the record for data-quality review and avoids showing fabricated metadata values.

---

### User Story 4 - Review the Same Metadata Later (Priority: P4)

As a player reviewing prior turns, I want match history to show the same metadata that was shown when the connection was accepted so that past decisions remain understandable and consistent.

**Why this priority**: History consistency matters after the live-turn experience is complete, but it depends on the live metadata behavior already working correctly.

**Independent Test**: Complete at least one accepted turn with metadata shown in the result, open detailed match history afterward, and verify the history shows the same team, season, and game type for that accepted connection.

**Acceptance Scenarios**:

1. **Given** a prior accepted connection with stored metadata, **When** the player opens detailed match history, **Then** the system shows the same team, season, and game type that were presented in the turn result.
2. **Given** a player reviews a previously accepted connection after later turns have occurred, **When** history is loaded, **Then** the metadata shown for that connection remains consistent with the original accepted result.

### Edge Cases

- A connection has multiple valid evidence records that share the same team but differ by season or game type; the system must keep the chosen primary context consistent between live display and history.
- The selected evidence record is missing only one required field; the system must still identify the missing context clearly instead of implying the remaining fields are a complete explanation.
- The selected evidence record is missing two or three required fields; the transparency notice must identify every missing required field without changing the accepted outcome.
- A player opens match history after reconnecting or after several more turns; the stored metadata must still match the original accepted result for each reviewed connection.
- Additional valid contexts exist, but the player never opens them; the default view must still communicate one complete primary context whenever complete metadata is available.
- A data-quality issue is flagged for an accepted connection and the underlying source is corrected later; historical review for that match must remain consistent with the metadata snapshot stored at acceptance time unless an explicit correction workflow is defined elsewhere.

## Requirements *(mandatory)*

### Assumptions

- This feature applies only after an existing validation flow has already accepted a submitted teammate connection during gameplay.
- Required explanatory metadata for a validated connection consists of team, season, and game type.
- The stored authoritative record for displayed connection context is the **Accepted Connection Metadata Snapshot**, also referred to as the **primary metadata snapshot** when distinguishing it from alternate valid contexts.
- Live accepted-connection metadata is visible to all active match participants so every player sees the same explanation for the authoritative accepted result.
- `active match participants` refers only to players currently in the live match session; `authorized match participants` refers to players who participated in the match and may review stored history after the live session ends.
- When multiple evidence records support the same accepted connection, showing one primary context by default and allowing access to additional contexts is the preferred transparency model for this feature.
- Match history stores a reviewable snapshot of accepted-connection metadata so that later history views do not depend on reconstructing the original presentation from scratch.
- If required metadata is incomplete for the selected supporting record, the accepted result should remain valid while the presentation explicitly discloses which required fields are missing in the selected supporting context.
- For this feature, `complete` metadata means the selected primary context has team, season, and game type; `incomplete` metadata means one or more of those three required fields are unavailable.
- For this feature, the turn-result metadata is considered timely only when it is available within 1 second after acceptance is finalized for at least 95% of accepted connections under normal operation.

### Functional Requirements

- **FR-001**: The system MUST retrieve the supporting team, season, and game type metadata for a validated accepted connection before presenting the accepted turn result.
- **FR-002**: The system MUST display the accepted connection with team, season, and game type in the turn result whenever those metadata fields are available for the selected supporting record.
- **FR-002a**: The live accepted turn result and its primary metadata MUST be shown to all active match participants for the match in which the connection was accepted.
- **FR-003**: The system MUST store the metadata shown in the accepted turn result with the corresponding accepted connection in match history.
- **FR-003a**: The Accepted Connection Metadata Snapshot MUST record the match, turn, accepted player, primary team, primary season, primary game type, completeness status, and any transparency notice shown at acceptance time.
- **FR-004**: The system MUST make stored connection metadata available when a player reviews detailed match history for that match.
- **FR-005**: If multiple valid evidence records support the same accepted connection, the system MUST select one primary record for the default turn-result display.
- **FR-005a**: The selected primary record MUST remain the primary metadata snapshot for live display, reconnect or resync replay, and historical review unless an explicit correction workflow is defined elsewhere.
- **FR-006**: If multiple valid evidence records support the same accepted connection, the system MUST allow players to review the additional valid contexts without changing the accepted outcome.
- **FR-006a**: If no additional valid contexts exist beyond the selected primary record, the system MUST either omit the additional-context review affordance or return an explicit empty result without changing the primary metadata snapshot.
- **FR-007**: Each additional valid context shown to the player MUST identify its team, season, and game type for the same accepted connection.
- **FR-008**: If the selected primary supporting record is missing one or more required metadata fields, the system MUST flag that record for data-quality review.
- **FR-008a**: For this feature, the required metadata fields are team, season, and game type; the metadata is incomplete whenever any one of those fields is missing.
- **FR-009**: If the selected primary supporting record is missing one or more required metadata fields, the system MUST show a transparency notice that the accepted connection metadata is incomplete.
- **FR-009a**: The transparency notice MUST state that the connection remains accepted, identify which required metadata fields are unavailable, and avoid implying player error or fabricated certainty.
- **FR-010**: The system MUST NOT fabricate, guess, or silently fill missing team, season, or game type values when required metadata is incomplete.
- **FR-011**: The metadata shown in match history for an accepted connection MUST match the metadata snapshot that was shown when the connection was accepted.
- **FR-012**: The system MUST preserve the same primary context for a given accepted connection across live turn feedback, reconnect/resync presentation, and history review.
- **FR-013**: Players reviewing a match they participated in MUST be able to distinguish the primary accepted context from any additional valid contexts when both are available.
- **FR-013a**: Detailed historical metadata and additional valid-context review MUST be available to authorized match participants for that match, including after match completion, and to approved `admin` review paths.
- **FR-014**: Under normal operation with complete metadata available, the system MUST present accepted-connection metadata quickly enough that players can review the result before continuing play.
- **FR-014a**: For FR-014, "quickly enough" MUST mean that at least 95% of accepted connections show their primary metadata within 1 second after acceptance is finalized.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping metadata selection, history snapshot creation, and data-quality flagging in backend-owned gameplay services while limiting the frontend to rendering live and historical metadata views.
- **CR-002 (Data Boundaries)**: The feature MUST preserve existing data ownership boundaries: identity, session, and profile ownership remain unchanged, while teammate evidence and connection metadata ownership remain with the NHL validation data domain.
- **CR-003 (Security)**: The feature MUST require a valid match session before live metadata is shown, MUST restrict detailed historical metadata and alternate-context review to authorized match participants or approved `admin` review paths, and MUST preserve role boundaries for `registered_user`, `guest_user`, and `admin`.
- **CR-004 (Real-Time Integrity)**: The metadata shown for an accepted connection MUST be server-authoritative, and reconnect or resync flows MUST replay the same accepted metadata context without diverging from the stored match record.
- **CR-004a (Real-Time Integrity)**: When a connection is accepted, the same primary metadata context MUST be broadcast to all active match participants so live clients converge on one explanation for the accepted result.
- **CR-005 (Testing and CI)**: Automated coverage MUST include accepted-connection metadata display, multiple-valid-context review, incomplete-metadata transparency handling, and history consistency before merge; contract coverage MUST be added if live-match or history interfaces change.
- **CR-006 (Traceability)**: User Story 1 maps to `UCs/UC-36.md` main success scenario, `SCs/SC-36.md` main success scenario narrative, and `ATs/AT-36.md` test AT-36-01; User Story 2 maps to `UCs/UC-36.md` extension 3a, `SCs/SC-36.md` alternative scenario 3a, and `ATs/AT-36.md` test AT-36-02; User Story 3 maps to `UCs/UC-36.md` extension 3b, `SCs/SC-36.md` alternative scenario 3b, and `ATs/AT-36.md` test AT-36-03; User Story 4 maps to `UCs/UC-36.md` extension 4a, `SCs/SC-36.md` alternative scenario 4a, and `ATs/AT-36.md` test AT-36-04.
- **CR-007 (Documentation)**: Player-facing turn-result and history guidance MUST explain what team, season, and game type represent, and operational documentation MUST describe how incomplete metadata is surfaced for review; Storybook updates are required for any changed frontend metadata-display components.

### Key Entities *(include if feature involves data)*

- **Accepted Connection Metadata Snapshot**: The authoritative stored record of the primary team, season, and game type displayed when a connection is accepted, reused for reconnect/resync and history review.
- **Alternate Evidence Context**: An additional valid team-season-game-type combination that also supports the same accepted connection.
- **Metadata Review Flag**: The review signal attached to an accepted connection when one or more required metadata fields are missing from the selected supporting record.
- **Match History Entry**: The stored turn-by-turn record that includes the accepted connection and its associated metadata snapshot for later review.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 accepted connections with complete metadata, 100% show team, season, and game type in the turn result before the next move is submitted.
- **SC-002**: In acceptance testing of at least 50 accepted connections with multiple valid evidence records, 100% show one primary context by default and 100% provide access to the additional valid contexts without changing the accepted result.
- **SC-003**: In acceptance testing of at least 50 accepted connections with incomplete metadata, 100% show a transparency notice, 100% are flagged for review, and 0% display fabricated team, season, or game type values.
- **SC-004**: In acceptance testing of at least 100 historical connection reviews, 100% show the same metadata values that were displayed when those connections were accepted.
- **SC-005**: In a representative test set of at least 300 accepted connections under normal operation with complete metadata available, at least 95% display their primary metadata within 1 second after acceptance is finalized.
