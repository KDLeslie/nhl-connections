# Feature Specification: Select Powerups Before a Match

**Feature Branch**: `012-select-prematch-powerups`  
**Created**: 2026-03-05  
**Status**: Draft  
**Input**: User description: "Select Powerups Before a Match (UC-12)."

## Clarifications

### Session 2026-03-05

- Q: What should happen if a player reaches match start without confirming a pre-match loadout? → A: Start the match with no powerups assigned.
- Q: Is an empty loadout a valid choice? → A: Player may intentionally confirm zero powerups as a valid loadout.
- Q: Can a player change a saved loadout before match start? → A: Player may reopen and resave the loadout until the setup window locks; last confirmed loadout wins.
- Q: What retry behavior should save failure use? → A: One automatic retry, then manual retry while the setup window remains open.
- Q: How should mode-ineligible powerups appear in pre-match selection? → A: Show ineligible powerups, but mark them unavailable and do not allow normal selection.

## Definitions

- **Open setup window**: The player may review, edit, confirm, replace, or retry a pre-match loadout.
- **Locked setup window**: Final match-start preparation has begun for that player, so no new selection, save, replacement, or retry is accepted.
- **Match started**: Gameplay has begun for that player.
- **Selection-data-unavailable state**: Current powerup options or selection rules are unavailable, so no new loadout confirmation can succeed until current data is restored or the setup window locks.
- **Mode-ineligible powerup**: A visible powerup that is not permitted in the current match mode.
- **Clear saved-loadout confirmation**: A player-facing message that states whether the latest submitted loadout was saved, an earlier confirmed loadout remains current, or no loadout is currently saved.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save a Valid Pre-Match Loadout (Priority: P1)

As a player preparing in a lobby or matchmaking flow for an upcoming multiplayer match, I want to choose my powerups before play begins so I can start the match with a planned strategy.

**Why this priority**: This is the main success path of UC-12 and the primary user value of the feature.

**Independent Test**: Can be fully tested by entering pre-match setup, choosing a valid set of powerups, confirming the choice, and verifying that the same loadout is available when the match starts.

**Acceptance Scenarios**:

1. **Given** a player is in a lobby or matchmaking flow for an upcoming match and is within the setup window, **When** the player opens pre-match powerup selection, **Then** the system displays available powerups, a one-sentence description of each powerup's strategic use, and the selection limit for the current mode.
2. **Given** a powerup is mode-ineligible for the current mode, **When** the player views pre-match powerup selection, **Then** the system still shows that powerup, marks it unavailable, and prevents the player from newly selecting it while it remains mode-ineligible.
3. **Given** a player selects one or more powerups in a loadout that satisfies all current rules, **When** the player confirms the selection, **Then** the system validates and saves that loadout for the upcoming match.
4. **Given** a player has a saved valid loadout for an upcoming match, **When** the match begins, **Then** the selected powerups are available to that player for in-match use.
5. **Given** a player revises selections before confirmation, **When** the player confirms the revised valid loadout, **Then** only the final confirmed selection is saved for that upcoming match.
6. **Given** a player intentionally leaves all powerups unselected during the setup window, **When** the player confirms the loadout, **Then** the system saves an empty loadout as the player's valid choice for that match.
7. **Given** a player already has a confirmed saved loadout and the setup window remains open, **When** the player reopens powerup selection and confirms a different valid loadout, **Then** the newly confirmed loadout replaces the earlier saved loadout for that match.
8. **Given** the setup flow is in a selection-data-unavailable state while the setup window is open, **When** the player tries to open or review pre-match powerup selection, **Then** the system explains that pre-match powerup selection is temporarily unavailable and prevents confirmation until current options and rules are available or the setup window locks.
9. **Given** a player reviews or changes a loadout without relying on a pointing device or color cues, **When** the player moves through powerup options, warnings, and confirmations, **Then** the current availability state, selection-count feedback, validation warnings, and saved-loadout outcome are all available in text and can be reviewed through keyboard-only navigation.
10. **Given** a person who is not the player assigned to the upcoming match attempts to view or change that player's pre-match loadout, **When** access is attempted, **Then** the system refuses access and does not expose or change the player's loadout data.
11. **Given** a player receives more than one successful confirmation while the setup window remains open, **When** the player views the current saved state before match start, **Then** the system shows only one current saved loadout outcome and identifies the most recently confirmed loadout as the active saved choice.

---

### User Story 2 - Correct Invalid Loadout Choices Before Match Start (Priority: P2)

As a player in pre-match setup, I want clear feedback when my chosen loadout breaks match rules so I can fix it before the match begins.

**Why this priority**: Preventing invalid loadouts protects fair play and covers the main validation extensions in UC-12.

**Independent Test**: Can be tested by attempting to exceed the selection limit and by selecting a mode-ineligible powerup, then verifying that the system blocks final save until the loadout is corrected.

**Acceptance Scenarios**:

1. **Given** a player has already selected the maximum allowed number of powerups, **When** the player attempts to select one more, **Then** the system blocks the extra selection, states the selection limit and that the extra choice was not added, keeps the current valid count unchanged, and keeps the player on the loadout screen.
2. **Given** a player's chosen loadout includes a mode-ineligible powerup, **When** the player confirms the loadout, **Then** the system marks the mode-ineligible powerup, explains that it cannot be used in this mode, prompts the player to revise the loadout, and prevents final save.
3. **Given** a player corrects an over-limit or mode-ineligible loadout, **When** the player resubmits a valid selection during the setup window, **Then** the system resumes normal validation and save flow.
4. **Given** a powerup was shown as selectable earlier in the open setup window but becomes mode-ineligible before confirmation, **When** the player confirms the loadout, **Then** the system identifies that change at confirmation time, explains that the player must remove or replace the affected powerup, and prevents final save until the loadout is revised.

---

### User Story 3 - Recover From Temporary Save Failure (Priority: P3)

As a player who has chosen a valid loadout, I want clear recovery behavior if saving fails so I know whether my strategy was actually applied before the match starts.

**Why this priority**: Temporary save failure is an explicit UC-12 extension and must not leave the player uncertain about match-start state.

**Independent Test**: Can be tested by simulating a temporary save failure after a valid confirmation and verifying that the player receives failure feedback, a retry path, and no false confirmation.

**Acceptance Scenarios**:

1. **Given** a player confirms a valid loadout, **When** saving fails for a temporary reason, **Then** the system informs the player that the loadout is not yet saved, performs one automatic retry using that candidate loadout, and, if the save is still unresolved while the setup window remains open, offers manual retry.
2. **Given** a temporary save failure occurs on first save attempt, **When** the system performs one automatic retry and that retry succeeds before match start, **Then** the system confirms the final loadout and assigns it to the upcoming match.
3. **Given** a temporary save failure still remains after the one automatic retry, **When** the player chooses manual retry without editing the loadout and the setup window is still open, **Then** the system retries that same candidate loadout, revalidates it against current rules, and saves it only if it still passes validation.
4. **Given** a temporary save failure still remains after the one automatic retry, **When** the player edits the loadout before manual retry and the setup window is still open, **Then** the system treats the edited selection as a new candidate loadout, revalidates it, and saves it only if the revised loadout passes validation.
5. **Given** a player already has a confirmed saved loadout and a replacement save attempt fails, **When** the failure is shown while the setup window remains open, **Then** the system states that the earlier confirmed loadout remains the current saved loadout unless a later save succeeds before the setup window locks.
6. **Given** a save or retry remains unresolved when the setup window locks, **When** the player returns to the pre-match view or the match proceeds, **Then** the system stops further save attempts, tells the player whether the match will start with the latest confirmed loadout or with no loadout, and disallows new edits or retries.
7. **Given** a player reaches match start without any confirmed saved loadout, **When** the match begins, **Then** the player starts the match with no powerups assigned.

### Edge Cases

- A powerup is shown when the player first opens setup but becomes mode-ineligible before confirmation; final validation must use the current rules at confirm time, identify the affected powerup, and require revision before save can succeed.
- A mode-ineligible powerup may appear in a candidate loadout only because it became ineligible after earlier display or because an earlier draft is being reopened; once it is marked mode-ineligible, the player cannot newly add it while that mode remains active.
- A mode-ineligible powerup must remain visible as unavailable rather than disappearing from the list.
- If the setup flow enters a selection-data-unavailable state during the open setup window, the system must not present stale options as current or allow a loadout to be confirmed.
- The player opens powerup selection near the end of the open setup window and the window locks before save finishes; the system must stop applying further edits, tell the player whether an earlier confirmed loadout still applies, and must not assign an unsaved or partial loadout to the match.
- The player corrects an invalid loadout after a warning; only the final revised valid selection may be saved.
- A retry succeeds after an earlier save failure; the player must receive one final confirmed loadout outcome, not duplicate or conflicting confirmations.
- A player confirms more than one valid loadout before the setup window locks; the most recent confirmed loadout must be the only active loadout carried into the match.
- After one automatic retry fails, the player may keep attempting manual retry only while the setup window remains open.
- If a replacement save attempt fails while an earlier confirmed loadout exists, the earlier confirmed loadout remains the current saved loadout until a later valid save succeeds or the setup window locks.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow only the player assigned to the upcoming match, while the setup window is open, to open the pre-match powerup selection view for that match.
- **FR-001a**: The system MUST refuse any attempt by a different person or inactive sign-in state to view or change another player's pre-match loadout.
- **FR-002**: The system MUST display each visible powerup with its name, a one-sentence description of its strategic use, and the current selection limit for the chosen match mode.
- **FR-002a**: The system MUST continue to display powerups that are mode-ineligible for the current mode, mark them unavailable, and prevent the player from newly selecting those powerups while they remain mode-ineligible.
- **FR-002b**: If current powerup options or loadout rules are unavailable while the setup window is open, the system MUST treat the setup flow as being in a selection-data-unavailable state, MUST tell the player that pre-match powerup selection is temporarily unavailable, and MUST prevent confirmation until current options and rules are available or the setup window locks.
- **FR-002c**: The system MUST present availability states, selection-count feedback, validation warnings, and saved-loadout outcomes in text that can be understood without relying on color alone and can be reviewed through keyboard-only navigation.
- **FR-003**: The system MUST allow the player to select and deselect powerups for the pending match loadout during the setup window.
- **FR-003a**: The system MUST allow the player to confirm zero selected powerups as a valid pre-match loadout.
- **FR-004**: Before final save, the system MUST validate the selected loadout against the configured selection limit, current powerup availability, and current match-mode restrictions.
- **FR-005**: If the player attempts to select more powerups than allowed, the system MUST block the extra selection, keep the prior valid selected count unchanged, and display a warning that states the selection limit and that the extra choice was not added.
- **FR-006**: If a selected powerup is mode-ineligible for the current mode, the system MUST identify that powerup, explain that it cannot be used in that mode, and require the player to remove or replace it before save can succeed.
- **FR-007**: The system MUST save only a validated loadout to the specific upcoming match and confirm the final saved selection to the player.
- **FR-007a**: While the setup window remains open, the system MUST allow a player to reopen powerup selection and save a replacement validated loadout for the same upcoming match.
- **FR-007b**: If a player confirms multiple valid loadouts before the setup window locks, the most recent confirmed loadout MUST be the only loadout assigned to the match at start.
- **FR-007c**: If a player receives more than one successful confirmation before the setup window locks, the system MUST show only one current saved-loadout outcome and MUST identify the most recently confirmed loadout as the active saved choice.
- **FR-008**: When the match begins, the system MUST make the player's saved pre-match loadout available for in-match use in that match.
- **FR-009**: If a validated loadout cannot be saved because of a temporary issue, the system MUST inform the player that save has not completed, MUST perform one automatic retry using that candidate loadout, and MUST provide manual retry while the setup window remains open if the automatic retry does not succeed.
- **FR-009a**: If the player uses manual retry without editing the loadout, the system MUST retry that same candidate loadout and MUST revalidate it against the current rules before saving.
- **FR-009b**: If the player edits the loadout after a failed save but before manual retry, the system MUST treat the edited selection as a new candidate loadout, MUST revalidate it, and MUST save only the most recently confirmed valid loadout.
- **FR-009c**: If a replacement save attempt fails while an earlier confirmed loadout already exists, the system MUST tell the player that the earlier confirmed loadout remains the current saved loadout unless a later save succeeds before the setup window locks.
- **FR-010**: The system MUST NOT treat an invalid, unsaved, partially saved, or superseded loadout as confirmed or active for the upcoming match.
- **FR-011**: When a player revises a loadout after any validation warning, the system MUST revalidate the revised selection before saving it.
- **FR-012**: If a powerup becomes mode-ineligible or otherwise unavailable between initial display and confirmation, the system MUST use confirmation-time validation, identify the affected powerup, and require revision before save can succeed.
- **FR-013**: If a player reaches the locked setup window or match start without a confirmed saved loadout, the system MUST start that player with no powerups assigned for that match.
- **FR-013a**: If the setup window locks while a save or retry is unresolved, the system MUST stop further save attempts, MUST tell the player whether the match will start with the latest confirmed loadout or with no loadout, and MUST disallow new edits or retries.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Authority)**: The feature MUST keep loadout review and confirmation in the player experience while final validation and match-start assignment remain governed by the shared match-setup rules.
- **CR-002 (Data Boundaries)**: The feature MUST not change ownership rules for account information, profile information, or gameplay relationship data; it only adds pre-match loadout selection, validation outcomes, and match-start assignment within match-setup records.
- **CR-003 (Access Control)**: Only the player assigned to the upcoming match may open, confirm, replace, or retry that player's pre-match loadout. Guest players and signed-in players follow the same competitive rules, and administrators receive no competitive override.
- **CR-004 (Match-Start Integrity)**: At match start, exactly one official outcome applies to each player: the latest confirmed loadout, an earlier confirmed loadout preserved after a failed replacement attempt, or no loadout because nothing was confirmed. The system MUST preserve a reviewable record of which outcome applied.
- **CR-005 (Release Readiness)**: The specification MUST remain traceable to acceptance coverage for valid save, over-selection, mode-ineligible selection, setup-data unavailability, and save-failure recovery before release.
- **CR-006 (Traceability)**: User Story 1 maps to the UC-12 main success scenario, the SC-12 main success scenario narrative, and AT-12-01; User Story 2 maps to UC-12 extension 3a and extension 4a, SC-12 alternative scenario 3a and alternative scenario 4a, and AT-12-02 and AT-12-03; User Story 3 maps to UC-12 extension 5a, SC-12 alternative scenario 5a, and AT-12-04.
- **CR-007 (Documentation)**: Player-facing guidance and team documentation MUST describe selection limits, mode-ineligible powerups, setup-window locking, replacement behavior, and save-failure outcomes.

### Assumptions

- This feature applies only to pre-match setup for multiplayer matches while the player is in a lobby or matchmaking flow for an upcoming match.
- The setup window moves through open, locked, and match-started states. It is open while the player may review, edit, confirm, replace, or retry a loadout; it becomes locked when final match-start preparation begins; and it becomes match-started when gameplay begins.
- Loadout rules already define the maximum number of selectable powerups and which powerups are allowed in each game mode.
- A valid confirmed loadout may contain zero powerups if the player intentionally chooses none.
- If a player does not confirm a loadout before match start, the player begins that match with no powerups assigned.
- A player may replace a previously confirmed loadout any time before the setup window locks.
- Mode-ineligible powerups remain visible in the selection view but cannot be newly selected while that mode is active.
- A powerup may appear in the catalog but still require final confirmation-time validation for current mode eligibility or availability.
- Save-failure recovery uses one automatic retry attempt followed by player-initiated manual retry while the setup window remains open.
- A clear saved-loadout confirmation tells the player whether the latest submitted loadout was saved, whether an earlier confirmed loadout still remains current, or whether no loadout is currently saved.

### Dependencies

- The lobby or matchmaking pre-match setup flow MUST provide an identifiable upcoming match context and whether the player's setup window is open, locked, or match-started.
- Current powerup options and loadout rules MUST be available before the player can confirm a loadout; if they are unavailable, the setup flow remains in the selection-data-unavailable state until current data is restored or the setup window locks.
- Match start flow and in-match powerup features MUST consume only the latest confirmed loadout still in force at the lock boundary, or no loadout if nothing was confirmed.

### Key Entities *(include if feature involves data)*

- **Pre-Match Powerup Option**: A powerup shown to the player with descriptive text and a current eligibility state for the upcoming match.
- **Match Powerup Loadout**: The set of powerups a specific player confirms for a specific upcoming match before play begins.
- **Loadout Validation Result**: The outcome of checking a selected loadout against selection limit, availability, and mode rules, including any player-facing warning reason.
- **Loadout Save Outcome**: The final state of a save attempt indicating confirmed assignment to the upcoming match or temporary failure requiring retry.
- **Match-Start Loadout Record**: The reviewable record of which confirmed loadout, if any, became the player's official starting loadout.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 30 valid pre-match loadouts confirmed during an open setup window, 100% are available to the correct player when the match begins.
- **SC-001a**: In acceptance testing of at least 10 intentionally confirmed empty loadouts, 100% start the match with no powerups assigned and are not treated as save failures.
- **SC-001b**: In acceptance testing of at least 10 cases where a player confirms more than one valid loadout before the setup window locks, 100% begin the match with only the most recently confirmed loadout active.
- **SC-002**: In acceptance testing of at least 20 over-selection attempts, 100% are blocked without the selected loadout count exceeding the configured limit, and 100% of warnings state the selection limit and that the extra choice was not added.
- **SC-003**: In acceptance testing of at least 20 mode-ineligible selection attempts, 100% of mode-ineligible powerups are identified before final save and 0% of invalid loadouts are confirmed.
- **SC-003a**: In acceptance testing of at least 10 cases where a powerup becomes mode-ineligible after initial display but before confirmation, 100% of affected selections are rejected at confirmation and require revision before save can succeed.
- **SC-004**: In moderated usability review with at least 20 players, including both guest and signed-in participants and covering both lobby and matchmaking entry points, at least 90% can choose and confirm a valid pre-match loadout on their first attempt without facilitator help.
- **SC-005**: In acceptance evaluation covering at least 30 successful initial saves, 30 successful replacement saves, and 30 successful retry-completed saves during open setup windows, with current powerup data available and no intentionally injected failure conditions, at least 95% of each group show a clear saved-loadout confirmation within 2 seconds of player submission.
- **SC-006**: In simulated temporary save-failure evaluation covering at least 30 first-attempt save failures, 100% trigger one automatic retry; if the setup window remains open and the save is still unresolved, 100% present manual retry; and 0% show an unsaved or partial loadout as confirmed or active.
- **SC-006a**: In acceptance testing of at least 10 cases where the setup window locks during an unresolved save or retry, 100% of players are told whether the match will begin with their latest confirmed loadout or with no loadout, and 0% can submit new edits or retries after the lock.
- **SC-007**: In accessibility review of the pre-match selection flow, 100% of availability states, selection-limit warnings, save-failure notices, and saved-loadout confirmations can be understood in text without relying on color alone and can be reviewed through keyboard-only navigation.
