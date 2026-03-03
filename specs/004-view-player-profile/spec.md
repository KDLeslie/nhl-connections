# Feature Specification: View Player Profile

**Feature Branch**: `004-view-player-profile`  
**Created**: 2026-03-01  
**Status**: Draft  
**Input**: User description: "UC-04 View Player Profile"

## Clarifications

### Session 2026-03-01

- Q: How should profile view handle an invalid or expired session? → A: Deny profile access and prompt re-login (registered) or new guest session.
- Q: How many recent games should be shown for registered players in the profile snapshot? → A: Show 5 most recent games in snapshot; full profile can show complete history.

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.
  
  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - Registered player views current profile snapshot (Priority: P1)

A registered player opens their profile to see their current rating status and recent activity in one place.

**Why this priority**: This is the primary value of the feature and the main UC-04 success path.

**Independent Test**: Can be fully tested by logging in as a registered player, opening profile view, and verifying current ELO, win/loss, and recent games are shown without trend/filter/sort features.

**Acceptance Scenarios**:

1. **Given** a logged-in registered player with profile data, **When** they select "View Profile", **Then** the system shows current ELO, current win/loss record, and recent games (or an empty recent-games state).
2. **Given** the profile is open, **When** underlying profile data changes and the player does not refresh or revisit, **Then** the displayed values remain unchanged.
3. **Given** the player refreshes the page or revisits profile later, **When** profile data is loaded again, **Then** the displayed snapshot reflects the latest current values.
4. **Given** a logged-in registered player is viewing profile summary, **When** they select "View Full History", **Then** the system shows complete historical game records for that registered player.

---

### User Story 2 - Guest player views limited profile (Priority: P2)

A guest player opens profile view and sees a limited profile summary appropriate for guest status.

**Why this priority**: Guests need predictable profile behavior during gameplay, but this is secondary to registered-player visibility.

**Independent Test**: Can be fully tested by opening profile as a guest and confirming default ELO, win/loss 0-0, and no recent games.

**Acceptance Scenarios**:

1. **Given** a valid guest session, **When** the guest selects "View Profile", **Then** the system shows default matchmaking ELO, win/loss as 0-0, and no recent games.

---

### User Story 3 - Player receives clear fallback when data is unavailable (Priority: P3)

Any player can still understand profile state when full data cannot be retrieved.

**Why this priority**: Reliability and trust are improved when retrieval failures and partial data are communicated clearly.

**Independent Test**: Can be tested by simulating total retrieval failure and partial retrieval, then verifying error or partial-data messaging.

**Acceptance Scenarios**:

1. **Given** profile data retrieval fails, **When** the player opens profile, **Then** the system shows an error state and does not show a profile summary.
2. **Given** only part of registered profile data is available, **When** the player opens profile, **Then** available values are shown and missing fields are clearly identified.
3. **Given** a registered or guest session is invalid or expired at profile-open time, **When** the player selects "View Profile", **Then** profile access is denied and a recovery action is shown (re-login or new guest session).
4. **Given** the profile snapshot is already visible and the session expires during that open view, **When** no explicit refresh/revisit occurs, **Then** the displayed snapshot remains unchanged; **and When** the player next refreshes or revisits profile, **Then** access is denied with the same recovery action.

### Edge Cases

- Player has no recent games yet: profile still renders with a clear empty recent-games state.
- Registered profile is missing one field (for example, recent games): available fields render and missing data is explicitly marked unavailable.
- Profile retrieval fails for either registered or guest player: a non-blocking error state is shown with retry possible by refresh/revisit.
- Player opens profile repeatedly in one session: each open operation returns the current snapshot at that time.
- Registered or guest session is invalid/expired at profile open: access is denied and the player is prompted to re-login or start a new guest session.
- Registered or guest session expires while profile remains open: visible snapshot does not auto-change, but the next refresh/revisit request is denied until session recovery.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow a player to open a profile summary from the game platform.
- **FR-002**: For a registered player, the system MUST display current ELO rating, current win/loss record, and the 5 most recent games in the profile summary.
- **FR-003**: For a guest player, the system MUST display default matchmaking ELO, win/loss record set to 0-0, and no recent games.
- **FR-004**: The system MUST display only current snapshot values in profile view and MUST NOT display historical trend data.
- **FR-005**: The system MUST NOT provide filtering or sorting controls within the profile view.
- **FR-006**: The profile summary view MUST remain static while open and MUST retrieve a new snapshot only when the player explicitly refreshes or revisits profile view.
- **FR-007**: If profile data retrieval fails, the system MUST show a profile-unavailable state with clear retry guidance and MUST NOT show misleading profile values.
- **FR-008**: If partial profile data is retrieved for a registered player, the system MUST display available data and clearly indicate missing data.
- **FR-009**: The system MUST enforce actor-consistent behavior by applying FR-003 and FR-010 to guest players, and FR-002, FR-008, FR-010, and FR-011 to registered players.
- **FR-010**: If a registered or guest session is invalid or expired, the system MUST deny profile access and present a clear recovery action (re-login for registered players, new guest session for guests).
- **FR-011**: For registered players only, the full profile history experience (triggered from profile summary via "View Full History" and served by `GET /api/profile/history`) MUST allow viewing complete historical game records beyond the 5-game snapshot shown in profile summary.
- **FR-012**: If a session expires while a profile snapshot is already open, the system MUST NOT force-change the already-visible snapshot; on the next explicit refresh/revisit request, session validity MUST be re-evaluated and invalid/expired sessions MUST be denied with recovery guidance.

### Non-Functional Requirements

- **NFR-001 (Performance)**: Profile summary requests for registered and guest players SHOULD return within 500 ms p95 in development test runs with local services available.
- **NFR-002 (Reliability)**: For deterministic UC-04 test fixtures, profile summary responses MUST be deterministic for identical request/session inputs.
- **NFR-003 (Security)**: Profile summary and history endpoints MUST reject invalid/expired sessions with 401 responses and no profile payload leakage.
- **NFR-004 (Usability)**: Error and partial-data states MUST include user-facing recovery or next-step guidance in clear plain language.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: This feature MUST keep profile display responsibilities in presentation flows and profile retrieval responsibilities in service flows, with clear boundary ownership across those layers.
- **CR-002 (Data Boundaries)**: Identity/profile attributes used for this feature remain owned by the account/profile data store; gameplay graph ownership remains unchanged.
- **CR-003 (Security)**: Access MUST be restricted to authenticated registered sessions and valid guest sessions, with role behavior aligned to `registered_user` and `guest_user`.
- **CR-004 (Real-Time Integrity)**: Profile view MUST be snapshot-based and non-auto-refreshing while open, preventing implicit real-time state drift in active sessions.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include main flow and all UC-04 extensions (guest, refresh/revisit, retrieval failure, partial data) and pass project CI quality gates.
- **CR-006 (Traceability)**: User stories and requirements MUST trace to [UC-04](../../UCs/UC-04.md), [SC-04](../../SCs/SC-04.md), and [AT-04](../../ATs/AT-04.md).
- **CR-007 (Documentation)**: Feature documentation MUST be updated where profile behavior, player-type differences, and error/partial-data outcomes are described.

### Assumptions

- A valid guest session is sufficient authorization to view guest profile summary.
- Default matchmaking ELO is pre-defined by product policy and available to the profile view.
- Full profile history retrieval is exposed through `GET /api/profile/history` and is available only to registered players.
- "Recent games" in profile summary is fixed to the 5 most recent games for registered players.
- Error states provide a path for retry via explicit refresh or revisit.

### Dependencies

- Player identity state (registered session or guest session) is available at profile-open time.
- Current profile attributes can be requested from the profile data source at profile-open time.
- Default matchmaking ELO is maintained as a configurable product value.

### Key Entities *(include if feature involves data)*

- **Player Profile Snapshot**: A point-in-time summary containing visible profile fields for the current request.
- **Registered Profile View**: A profile presentation for registered players containing current ELO, current win/loss, and recent games.
- **Guest Profile View**: A profile presentation for guest players containing default ELO, win/loss 0-0, and no recent games.
- **Profile Retrieval Outcome**: Result state for a profile request: complete data, partial data, or unavailable data with user-facing messaging.

### Traceability Matrix

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) |
|--------|--------|--------|
| FR-001 | User Story 1 - Scenario 1; User Story 2 - Scenario 1 | AT-04-01, AT-04-02 |
| FR-002 | User Story 1 - Scenario 1 | AT-04-01 |
| FR-003 | User Story 2 - Scenario 1 | AT-04-02 |
| FR-004 | User Story 1 - Scenario 1 | AT-04-01, AT-04-07 |
| FR-005 | User Story 1 - Scenario 1 | AT-04-01, AT-04-08 |
| FR-006 | User Story 1 - Scenario 2 and 3 | AT-04-03, AT-04-04 |
| FR-007 | User Story 3 - Scenario 1 | AT-04-05 |
| FR-008 | User Story 3 - Scenario 2 | AT-04-06 |
| FR-009 | User Story 1 - Scenario 1 and 4; User Story 2 - Scenario 1; User Story 3 - Scenario 2 and 3 | AT-04-01, AT-04-02, AT-04-05, AT-04-06 |
| FR-010 | User Story 3 - Scenario 3 | AT-04-05 (session-invalid variant) |
| FR-011 | User Story 1 - Scenario 4 | AT-04-01 |
| FR-012 | User Story 3 - Scenario 4 | AT-04-03, AT-04-04, AT-04-05 (session-expiry variant) |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of registered-player profile opens show current ELO and win/loss values, and recent games or an empty state.
- **SC-002**: In acceptance testing, 100% of guest profile opens show default ELO, win/loss 0-0, and no recent games.
- **SC-003**: In acceptance testing, 100% of profile pages remain unchanged for at least 60 seconds while open without explicit refresh/revisit.
- **SC-004**: In acceptance testing, after explicit refresh/revisit following underlying data change, updated values appear in 100% of attempts.
- **SC-005**: In acceptance testing, 100% of simulated retrieval failures and partial-data cases show clear user-facing states without blank or misleading profile content.
