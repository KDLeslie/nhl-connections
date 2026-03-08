# Feature Specification: View Opponents' ELO in Match

**Feature Branch**: `027-view-opponent-elo`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-27 View Opponents' ELO in Match for the NHL connections-oriented multiplayer game."

## Definitions

- **Competitive rating**: A participant's ELO-based skill value used to communicate competitive strength.
- **Exact rating display**: Showing a participant's numeric ELO value directly in the match roster or participant panel.
- **Restricted rating display**: A policy-limited presentation that withholds exact ELO and replaces it with a generic `rating hidden` status.
- **Participant rating state**: One of four canonical player-visible outcomes for a roster member: `exact_rating`, `provisional_unrated`, `rating_hidden`, or `temporarily_unavailable`.
- **Loading state**: The transient roster or participant-panel state shown while the latest request for current participant rating data is still unresolved; loading state must not present stale exact values as current.
- **Current participant rating data**: The most recent successful or partially successful retrieval result for a current roster member under the current match visibility policy; stale data from an earlier roster membership or policy state does not count as current.
- **Temporary-unavailable notice**: The player-visible roster or participant-panel message that one or more participant rating states cannot currently be shown because retrieval is temporarily unavailable; the notice remains visible until the latest retry cycle succeeds for all affected participants or the panel closes.

## Assumptions

- The product already has a mode-based visibility-policy input that identifies whether the current request is ranked, non-ranked, or privacy-restricted; this feature defines only the resulting participant outputs of that policy, namely exact ELO in ranked modes without privacy restriction and `rating hidden` in non-ranked or privacy-restricted modes.
- UC-27 is focused on viewing other participants' competitive rating context in a current match or pre-match room; any display of the requesting player's own ELO continues to be governed by existing rating features.
- Persistent ELO creation and post-match ELO updates are handled by previously defined competitive-rating features and are not redefined here.
- Participants without an established competitive rating can appear in the same roster as participants with established ratings and must be presented with a non-numeric status rather than an invented value.
- Temporary rating-retrieval recovery uses both automatic retry and a manual retry action so players are not forced to leave the match to refresh rating information.

## Dependencies

- Current match or pre-match participant identity must be available so rating context can be associated with the correct roster entries.
- Existing competitive-rating records or provisional/unrated status must be available from the rating domain when present.
- The current match mode's rating-visibility policy input must be available when the roster or participant panel is opened, refreshed, or reloaded after reconnect.
- The current match experience must support showing per-participant rating context, loading state, and temporary status messages without interrupting gameplay.
- Reconnect or resync orchestration must be able to trigger the same match-scoped rating reload rules used for ordinary roster open or refresh behavior.

## Clarifications

### Session 2026-03-08

- Q: In which match modes should exact opponent ELO be shown? → A: Show exact opponent ELO only in ranked modes; show restricted context in non-ranked or privacy-restricted modes.
- Q: What should restricted opponent-rating display show in non-ranked or privacy-restricted modes? → A: Show only a generic `rating hidden` status.
- Q: How should the system recover from temporary opponent-rating retrieval failures? → A: Use both automatic and manual retry.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare Opponent Skill Context In Match (Priority: P1)

As a player in a multiplayer match, I want opening the roster or participant panel to retrieve rating context for current participants and show each opponent's allowed competitive rating context beside their name so I can judge the level of competition before and during play.

**Why this priority**: Exact or policy-permitted opponent rating visibility is the core user value of UC-27. Without it, the feature does not help players understand competitive context.

**Independent Test**: Can be fully tested by opening a pre-match room or in-game participant panel in a ranked mode and verifying that each eligible opponent's current ELO appears beside the correct participant name.

**Acceptance Scenarios**:

1. **Given** a player is in a ranked pre-match room with known participants, **When** the player opens the roster and the system retrieves rating data for all current participants, **Then** each opponent with an established rating shows their current exact ELO next to their name.
2. **Given** the same player opens the in-game participant panel for that ranked match, **When** the panel loads or refreshes and the system retrieves current participant rating data, **Then** each eligible opponent's displayed rating context matches the allowed presentation for that match and remains attached to the correct participant identity.
3. **Given** the player opens the roster or participant panel and the latest participant-rating request is still unresolved, **When** the loading state is shown, **Then** unresolved participants show a loading state and no stale exact ELO is presented as current.

---

### User Story 2 - Recognize Provisional Or Unrated Opponents (Priority: P2)

As a player viewing the match roster, I want opponents without an established rating to be labeled clearly so I do not confuse them with hidden or missing data.

**Why this priority**: Clear handling of provisional or unrated opponents prevents players from misreading the roster and supports fair interpretation of match difficulty.

**Independent Test**: Can be fully tested by opening a match roster that includes at least one participant without an established ELO and verifying that the participant is labeled provisional or unrated instead of receiving a numeric value.

**Acceptance Scenarios**:

1. **Given** an opponent in the current roster has no established competitive rating, **When** the player opens the roster or participant panel, **Then** that opponent is labeled provisional or unrated instead of showing a numeric ELO.
2. **Given** a match contains both established-rated and provisional or unrated opponents, **When** rating context is displayed, **Then** each opponent shows the correct per-participant status without replacing an established opponent's allowed rating display with a provisional or unavailable label.

---

### User Story 3 - Handle Restricted Or Unavailable Rating Displays Clearly (Priority: P3)

As a player viewing participants in different match modes or during temporary service issues, I want clear feedback when exact ratings are restricted or unavailable so I can still use the roster without being misled.

**Why this priority**: Competitive trust depends on showing only allowed and reliable rating context, especially when policy restricts visibility or retrieval is temporarily unavailable.

**Independent Test**: Can be fully tested by first opening a match in a mode that restricts exact ELO display and then simulating temporary rating-retrieval failure, confirming that the panel shows policy-compliant alternatives or a temporary-unavailable state without inventing exact values.

**Acceptance Scenarios**:

1. **Given** the current match mode restricts exact opponent ELO display, **When** the player opens the roster or participant panel, **Then** the system shows only a generic `rating hidden` status for each affected opponent.
2. **Given** opponent rating retrieval is temporarily unavailable when the player opens the roster or participant panel, **When** the retrieval attempt fails, **Then** the system shows a temporary-unavailable notice, keeps participant names visible, keeps already available participant rating states readable, keeps panel close behavior operable, automatically retries in the background, and provides a manual retry action.
3. **Given** opponent ratings were temporarily unavailable and a later retry succeeds, **When** refreshed data becomes available, **Then** the temporary-unavailable state is replaced with the correct policy-permitted presentation without requiring the player to leave the current match.
4. **Given** some participant ratings are available while others are temporarily unavailable, **When** the roster or participant panel finishes a partial-success retrieval, **Then** available participants keep their current permitted rating states, unavailable participants are marked temporarily unavailable, and the panel-level temporary-unavailable notice remains visible until all affected participants recover or the panel closes.
5. **Given** repeated automatic retries continue to fail while the roster or participant panel remains open, **When** the player continues viewing the match roster, **Then** the roster remains stable, the temporary-unavailable notice stays visible, and the manual retry action remains available without switching to a contradictory state.
6. **Given** a player reconnects or resynchronizes during an active match, **When** the participant panel reloads, **Then** the system requests current participant rating data again and restores the correct policy-permitted participant rating states for the current roster.

### Edge Cases

- Some participants have established ratings while others are provisional, unrated, restricted by policy, or temporarily unavailable in the same roster; each participant must show the correct individual state.
- The player opens the participant panel while rating retrieval is still in progress; the system must avoid guessed, stale, or mismatched values while loading completes.
- A participant leaves or is removed from the pre-match room before rating data returns; that participant's rating context must not remain visible in the active roster.
- If visibility policy becomes stricter between pre-match and in-game views, the next refresh must remove any no-longer-permitted exact values and apply the stricter presentation.
- Repeated retry failures must preserve a stable roster with participant names visible, already available participant states readable, close and retry actions operable, and clear temporary-unavailable feedback rather than oscillating between contradictory values.
- If a new participant joins while the latest rating request is still unresolved, that participant must appear with loading state or a later current permitted state from the newest request cycle rather than inheriting another participant's prior rating state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow a player in a current pre-match room or active match participant panel to view rating context for the participants in that same match.
- **FR-001a**: When a player opens or refreshes the match roster or participant panel, the system MUST request current rating context for the participants in that same match before showing the available participant rating states.
- **FR-001b**: While the latest request for current participant rating data is still unresolved, the system MUST show a loading state for unresolved participants and MUST NOT present stale exact values, stale restricted states, or stale provisional labels as current participant rating data.
- **FR-002**: In ranked match modes, when an opponent has an established competitive rating, the system MUST show that opponent's current exact ELO next to their match identity.
- **FR-003**: Opponent rating context exposed by this feature MUST be limited to participants in the current match or pre-match room and MUST NOT become a public roster view outside that context.
- **FR-004**: When an opponent has no established competitive rating, the system MUST show a clear provisional or unrated label instead of a numeric ELO value.
- **FR-005**: In non-ranked or privacy-restricted match modes, the system MUST replace exact opponent ELO with a generic `rating hidden` status for each affected opponent.
- **FR-006**: To enforce FR-005, the system MUST suppress exact opponent ELO anywhere the current mode or visibility policy forbids exact display.
- **FR-007**: If rating retrieval for the roster request is temporarily unavailable, the system MUST show a temporary-unavailable notice while keeping participant names visible, already available participant rating states readable, panel open and close behavior operable, and retry actions operable.
- **FR-007a**: When some participant ratings are temporarily unavailable while others can still be shown, the system MUST present a partial-success roster or panel state that keeps available participants visible, marks affected participants as `temporarily_unavailable`, and keeps the panel-level temporary-unavailable notice visible until all affected participants recover or the panel closes.
- **FR-008**: After a temporary-unavailable result, the system MUST begin the first automatic retry within 5 seconds, MUST provide a manual retry action during the same temporary-unavailable period, and MUST refresh the participant view with returned current rating context once retrieval succeeds.
- **FR-008a**: If temporarily unavailable participant states remain while the roster or panel stays open, the system MUST continue automatic retries at intervals of no more than 15 seconds, MUST keep the panel stable between retries, and MUST keep the manual retry action visible until success or panel closure.
- **FR-009**: Extending FR-007 and FR-007a for participant-level failures, if rating context is unavailable for a specific participant while other participants can still be presented, the system MUST show a `temporarily_unavailable` state for that participant, MUST keep the whole-panel temporary-unavailable notice visible, and MUST NOT display guessed or stale exact values as current.
- **FR-010**: Rating context shown for the same participant in pre-match and in-match views of the same match MUST be derived from the most recent successful or partially successful request for that participant under the current visibility policy, and stale values from an earlier roster state or policy state MUST NOT be presented as current after refresh, retry, or reconnect.
- **FR-011**: Viewing opponent rating context in this feature MUST be read-only and MUST NOT create, change, or recalculate any participant's ELO.
- **FR-012**: Any validated participant in the current match, including a registered or guest participant when the match allows that access, MUST be able to view only the policy-permitted opponent rating context for that same match roster.
- **FR-013**: The system MUST keep rating context aligned to the correct participant identity across roster refreshes, retries, and pre-match-to-match transitions.
- **FR-013a**: If roster membership changes while a request, retry, or refresh is in progress, the system MUST remove departed participants from the active roster view, MUST NOT attach their previous rating states to remaining participants, and MUST show loading state or the latest current permitted state for newly joined participants according to the newest request cycle.
- **FR-014**: The system MUST record operational failures related to temporary-unavailable rating retrieval and visibility-policy application without exposing hidden ratings or other secrets in player-visible messaging.
- **FR-015**: Roster and participant-panel requirements for rating states, temporary notices, and retry actions MUST be accessible to keyboard-only users and screen-reader users through text-equivalent state labels and operable retry controls.
- **FR-016**: Player-facing labels and notices for `rating hidden`, `provisional`, `unrated`, and temporary-unavailable recovery MUST use canonical terminology that preserves the same meaning when localized.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping participant-rating retrieval and visibility-policy determination in backend-owned match and profile flows while limiting frontend responsibility to roster presentation and player messaging.
- **CR-002 (Data Boundaries)**: The feature MUST keep persistent ELO ownership in SQLite-backed account/profile data; Neo4j ownership for NHL teammate graph validation remains unchanged.
- **CR-003 (Security)**: The feature MUST require valid match-session access before showing participant rating context, limit `registered_user` and `guest_user` views to their current match roster, and avoid introducing any new `admin` override flow for opponent rating visibility.
- **CR-004 (Real-Time Integrity)**: Opponent ELO display MUST remain read-only and MUST NOT alter server-authoritative turn order, timers, move validation, or reconnect outcomes; reconnect or resync behavior MUST restore the same policy-compliant participant rating context for the active match.
- **CR-005 (Testing and CI)**: Automated coverage before merge MUST include exact opponent-rating display, provisional or unrated labeling, policy-restricted display, temporary-unavailable behavior, retry refresh, and participant-scoping behavior.
- **CR-006 (Traceability)**: User stories and requirements MUST map to [UC-27](../../UCs/UC-27.md), [SC-27](../../SCs/SC-27.md), and [AT-27](../../ATs/AT-27.md).
- **CR-007 (Documentation)**: Player-facing match-roster guidance and any updated competitive-rating help text MUST explain exact, restricted, provisional or unrated, and temporarily unavailable participant rating states introduced by this feature.

### Key Entities *(include if feature involves data)*

- **Match Participant Rating View**: The player-visible rating context for one participant in the current match, including identity, allowed rating presentation, and temporary state if rating data cannot currently be shown.
- **Rating Visibility Policy**: The rule set for the current match mode that determines whether exact opponent ELO is shown, restricted, or withheld.
- **Participant Rating Status**: The participant-specific outcome used in the roster, such as exact rating available, provisional or unrated, restricted, or temporarily unavailable.
- **Rating Retrieval Attempt**: One attempt to load participant rating context for the current roster, including success, partial success, or temporary-unavailable outcomes.

### Traceability Matrix

| Item | Maps To |
|------|---------|
| User Story 1 | UC-27 Main Success Scenario; SC-27 Main Success Scenario Narrative; AT-27-01 |
| User Story 2 | UC-27 Extension 3a; SC-27 Alternative Scenario 3a; AT-27-02 |
| User Story 3 Scenario 1 | UC-27 Extension 4a; SC-27 Alternative Scenario 4a; AT-27-04 |
| User Story 3 Scenario 2-3 | UC-27 Extension 2a; SC-27 Alternative Scenario 2a; AT-27-03 |
| User Story 1 Scenario 2-3; Edge Cases 2-4 | Supplementary participant-identity, loading, and policy-transition validation defined during planning |
| User Story 3 Scenario 4-6; Edge Case 1; Edge Case 5-6 | Supplementary mixed-state roster, repeated-retry, partial-success, and reconnect-reload validation defined during planning |

All normative requirements in this specification use stable `FR-*` and `CR-*` identifiers. Any new normative requirement added in later revisions MUST be assigned a new stable ID and added to the requirement traceability table below before review approval.

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|-------------|------------------------|-----------------------------------------------|
| FR-001 | User Story 1 Scenario 1-2; User Story 3 Scenario 1-2 | AT-27-01, AT-27-03, AT-27-04 |
| FR-001a | User Story 1 Scenario 1-2 | AT-27-01 plus roster-open and panel-refresh retrieval validation defined during planning |
| FR-001b | User Story 1 Scenario 3; Edge Case 2; Edge Case 6 | Loading-state and stale-value suppression validation defined during planning |
| FR-002 | User Story 1 Scenario 1-2 | AT-27-01 |
| FR-003 | User Story 1 Scenario 1; User Story 3 Scenario 1 | AT-27-01, AT-27-04 plus match-scope access validation defined during planning |
| FR-004 | User Story 2 Scenario 1-2 | AT-27-02 |
| FR-005 | User Story 3 Scenario 1 | AT-27-04 |
| FR-006 | User Story 3 Scenario 1 | AT-27-04 plus restricted-value suppression validation defined during planning |
| FR-007 | User Story 3 Scenario 2; User Story 3 Scenario 5 | AT-27-03 plus roster-usability validation defined during planning |
| FR-007a | User Story 3 Scenario 4; Edge Case 1 | Partial-success panel-state validation defined during planning |
| FR-008 | User Story 3 Scenario 2-3 | AT-27-03 plus automatic-retry timing validation defined during planning |
| FR-008a | User Story 3 Scenario 5; Edge Case 5 | Repeated-retry stability validation defined during planning |
| FR-009 | User Story 3 Scenario 4; Edge Case 1 | Partial-availability participant-state validation defined during planning |
| FR-010 | User Story 1 Scenario 2; User Story 3 Scenario 3 and 6; Edge Case 4 | Cross-surface consistency and stale-value suppression validation defined during planning |
| FR-011 | User Story 1 Scenario 1-2; User Story 3 Scenario 1-6 | Scope-boundary validation defined during planning |
| FR-012 | User Story 1 Scenario 1; User Story 3 Scenario 1-2 | Match-participant access validation defined during planning; AT-27-01, AT-27-03, AT-27-04 |
| FR-013 | User Story 1 Scenario 2; Edge Case 2-3 | Participant-identity alignment validation defined during planning |
| FR-013a | Edge Case 3; Edge Case 6 | Join or leave reconciliation validation defined during planning |
| FR-014 | User Story 3 Scenario 2-5; Edge Case 5 | Operational-event validation defined during planning |
| FR-015 | User Story 3 Scenario 1-5; Edge Case 2 | Accessibility review validation defined during planning |
| FR-016 | User Story 2 Scenario 1; User Story 3 Scenario 1-5 | Localization and canonical-terminology validation defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 pre-match or in-match roster loads in modes that permit exact opponent ELO display, 100% show the correct exact value beside the correct eligible opponent, with at least 95% of visible rating results appearing within 3 seconds of opening the roster or participant panel.
- **SC-001a**: In acceptance testing of at least 100 pre-match and 100 in-match roster opens or refreshes across ranked, restricted, and mixed-state conditions, at least 95% of non-failed requests show each current participant in loading, exact, provisional or unrated, or `rating hidden` state within 3 seconds of the request starting.
- **SC-002**: In acceptance testing of at least 40 roster loads that include one or more opponents without an established rating, 100% label those opponents as provisional or unrated, and 0% show a fabricated exact ELO for them.
- **SC-003**: In acceptance testing of at least 40 roster loads in modes with restricted opponent-rating visibility, 100% replace exact opponent ELO with a generic `rating hidden` status, and 0% expose an exact opponent ELO where policy forbids it.
- **SC-004**: In acceptance testing of at least 30 temporary rating-retrieval outages, 100% show a temporary-unavailable notice, 100% keep participant names visible, already available participant rating states readable, and close plus manual-retry actions operable, 100% trigger an automatic retry while also exposing a manual retry action, and 100% provide a refresh path that can populate rating context once retrieval recovers.
- **SC-004a**: In acceptance testing of at least 30 temporary rating-retrieval outages, 100% show the temporary-unavailable notice within 1 second of the failed retrieval result, keep that notice visible until all affected participants recover or the panel closes, and clear it within 1 second after the first fully successful recovery result.
- **SC-005**: In acceptance testing of at least 50 mixed-state roster refreshes or participant-panel transitions, 100% keep rating context attached to the correct participant identity, and 0% show stale values as another participant's current rating.
- **SC-006**: In moderated review with at least 20 players using pre-match or in-match participant panels, at least 90% can correctly tell whether an opponent is exactly rated, provisional or unrated, restricted by policy, or temporarily unavailable without facilitator help.
