# Specify step validations

For each use case, do the following:

#### confirm that spec.md repeats the information in the use cases, especially the flows, without making any changes beyond style and grammar.

#### Check that the functional requirements are congruent to the use case.

## UC-01

User story is from the summary of UC-01, and is consistent with SC-01 main scenario narrative.
Main acceptance scenario is repeated from AT-01-01.
Main flow outcome (ELO + match history tracking enabled after account creation) is repeated from SC-01 main narrative and AT-01-01 expected results.
Side flow is repeated from UC-01 extension 4a and SC-01 Alternative Path 4a.
Side flow is repeated from AT-01-02.
Side flow is repeated from AT-01-03.
Side flow is repeated from AT-01-04.
Side flow is repeated from AT-01-05.
Side flow is repeated from UC-01 extension 5a and SC-01 Alternative Path 5a.
Side flow is repeated from AT-01-06.
Side flow is repeated from AT-01-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-01/SC-01/AT-01 flow behavior.
FR-011 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-01/SC-01/AT-01, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-01 under the updated criterion (clarification changes allowed).

## UC-02

User story is from the summary of UC-02, and is consistent with SC-02 main scenario narrative.
Main acceptance scenario is repeated from AT-02-01.
Main flow outcome (guest starts and plays without account creation; guest session terminates on exit) is repeated from SC-02 main narrative and AT-02-01 expected results.
Side flow is repeated from UC-02 extension 2a and SC-02 Alternative Path 2a.
Side flow is repeated from AT-02-02.
Side flow is repeated from UC-02 extension 3a and SC-02 Alternative Path 3a.
Side flow is repeated from AT-02-03.
Recovery flow is repeated from AT-02-04.
Session-end access prevention behavior is repeated from AT-02-05.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-011 map directly to UC-02/SC-02/AT-02 flow behavior.
FR-012 through FR-014 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-02/SC-02/AT-02, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-02 under the updated criterion (clarification changes allowed).

## UC-03

User story is from the summary of UC-03, and is consistent with SC-03 main scenario narrative.
Main acceptance scenario is repeated from AT-03-01.
Main flow outcome (registered player authenticates, session is established, and profile/ELO data is loaded before access) is repeated from SC-03 main narrative and AT-03-01 expected results.
Main flow “Remember Me” behavior is repeated from UC-03 step 3, SC-03 main narrative, and AT-03-02.
Side flow is repeated from UC-03 extension 4a and SC-03 Alternative Path 4a.
Side flow is repeated from AT-03-03.
Side flow is repeated from UC-03 extension 4b and SC-03 Alternative Path 4b.
Side flow is repeated from AT-03-04.
Recovery flow is repeated from AT-03-05.
Side flow is repeated from UC-03 extension 4c and SC-03 Alternative Path 4c.
Side flow is repeated from AT-03-06.
Side flow is repeated from AT-03-07.
Side flow is repeated from UC-03 extension 5a and SC-03 Alternative Path 5a.
Side flow is repeated from AT-03-08.
Side flow is repeated from UC-03 extension 6a and SC-03 Alternative Path 6a.
Side flow is repeated from AT-03-10.
Side flow is repeated from UC-03 extension 6b and SC-03 Alternative Path 6b.
Side flow is repeated from AT-03-11.
Session-management behavior is repeated from AT-03-12.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-018 map to UC-03/SC-03/AT-03 flow behavior.
FR-008/FR-009 lockout thresholds and duration, FR-012a one-time-code MFA scope, FR-014 concurrent-session policy choice, FR-017 partial-profile access handling, and FR-018 no inactivity timeout come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-03/SC-03/AT-03, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-03 under the updated criterion (clarification changes allowed).

## UC-04

User story is from the summary of UC-04, and is consistent with SC-04 main scenario narrative.
Main acceptance scenario is repeated from AT-04-01.
Main flow outcome (player views current profile snapshot with ELO, win/loss, and recent games if applicable) is repeated from SC-04 main narrative and AT-04-01 expected results.
Main flow static-view behavior (no automatic refresh while open) is repeated from UC-04 step 5, SC-04 main narrative, and AT-04-03.
Side flow is repeated from UC-04 extension 2a and SC-04 Alternative Path 2a.
Side flow is repeated from AT-04-02.
Side flow is repeated from UC-04 extension 2b and SC-04 Alternative Path 2b.
Side flow is repeated from AT-04-04.
Side flow is repeated from UC-04 extension 2c and SC-04 Alternative Path 2c.
Side flow is repeated from AT-04-05.
Side flow is repeated from UC-04 extension 3a and SC-04 Alternative Path 3a.
Side flow is repeated from AT-04-06.
No-historical-trend behavior is repeated from AT-04-07.
No-filter/sort behavior is repeated from AT-04-08.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map to UC-04/SC-04/AT-04 flow behavior.
FR-002 (5-game snapshot), FR-010 (invalid/expired session handling), and FR-011 (full profile can show complete history beyond snapshot) are supported by the clarification outcomes and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies are plausible and largely consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-04/SC-04/AT-04, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-04 under the updated criterion (clarification changes allowed).

## UC-05

User story is from the summary of UC-05, and is consistent with SC-05 main scenario narrative.
Main acceptance scenario is repeated from AT-05-01.
Main flow outcome (player is connected to a live game session, assigned a seat/slot, and sees the game state including players, rules, and current turn status) is repeated from SC-05 main narrative and AT-05-01 expected results.
Side flow is repeated from UC-05 extension 4a and SC-05 Alternative Path 4a.
Side flow is repeated from AT-05-03.
Side flow is repeated from UC-05 extension 4b and SC-05 Alternative Path 4b.
Side flow is repeated from AT-05-04.
Side flow is repeated from UC-05 extension 5a and SC-05 Alternative Path 5a.
Side flow is repeated from AT-05-05.
Side flow is repeated from UC-05 extension 6a and SC-05 Alternative Path 6a.
Side flow is repeated from AT-05-06.
Side flow is repeated from UC-05 extension 8a and SC-05 Alternative Path 8a.
Side flow is repeated from AT-05-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-05/SC-05/AT-05 flow behavior.
FR-010 timeout duration comes from the clarification session and is a valid addition per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-05/SC-05/AT-05, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-05 under the updated criterion (clarification changes allowed).

## UC-06

User story is from the summary of UC-06, and is consistent with SC-06 main scenario narrative.
Main acceptance scenario is repeated from AT-06-01.
Main flow outcome (player creates a lobby, system assigns a unique lobby code, and player waits for opponent to join) is repeated from SC-06 main narrative and AT-06-01 expected results.
Side flow is repeated from UC-06 extension 2a and SC-06 Alternative Path 2a.
Side flow is repeated from AT-06-02.
Side flow is repeated from UC-06 extension 3a and SC-06 Alternative Path 3a.
Side flow is repeated from AT-06-03.
Side flow is repeated from UC-06 extension 4a and SC-06 Alternative Path 4a.
Side flow is repeated from AT-06-04.
Side flow is repeated from UC-06 extension 5a and SC-06 Alternative Path 5a.
Side flow is repeated from AT-06-05.
Side flow is repeated from UC-06 extension 6a and SC-06 Alternative Path 6a.
Side flow is repeated from AT-06-06.
Side flow is repeated from UC-06 extension 7a and SC-06 Alternative Path 7a.
Side flow is repeated from AT-06-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-06/SC-06/AT-06 flow behavior.
FR-013 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-06/SC-06/AT-06, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-06 under the updated criterion (clarification changes allowed).

## UC-07

User story is from the summary of UC-07, and is consistent with SC-07 main scenario narrative.
Main acceptance scenario is repeated from AT-07-01.
Main flow outcome (player selects a ranked match game mode, system matches with opponent of similar ELO, match session is created and players begin gameplay) is repeated from SC-07 main narrative and AT-07-01 expected results.
Side flow is repeated from UC-07 extension 2a and SC-07 Alternative Path 2a.
Side flow is repeated from AT-07-02.
Side flow is repeated from UC-07 extension 3a and SC-07 Alternative Path 3a.
Side flow is repeated from AT-07-03.
Side flow is repeated from UC-07 extension 4a and SC-07 Alternative Path 4a.
Side flow is repeated from AT-07-04.
Side flow is repeated from UC-07 extension 5a and SC-07 Alternative Path 5a.
Side flow is repeated from AT-07-05.
Side flow is repeated from UC-07 extension 6a and SC-07 Alternative Path 6a.
Side flow is repeated from AT-07-06.
Side flow is repeated from UC-07 extension 7a and SC-07 Alternative Path 7a.
Side flow is repeated from AT-07-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-07/SC-07/AT-07 flow behavior.
FR-013 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-07/SC-07/AT-07, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-07 under the updated criterion (clarification changes allowed).

## UC-08

User story is from the summary of UC-08, and is consistent with SC-08 main scenario narrative.
Main acceptance scenario is repeated from AT-08-01.
Main flow outcome (player selects casual match game mode, system matches with any available opponent, match session is created and players begin gameplay) is repeated from SC-08 main narrative and AT-08-01 expected results.
Side flow is repeated from UC-08 extension 2a and SC-08 Alternative Path 2a.
Side flow is repeated from AT-08-02.
Side flow is repeated from UC-08 extension 3a and SC-08 Alternative Path 3a.
Side flow is repeated from AT-08-03.
Side flow is repeated from UC-08 extension 4a and SC-08 Alternative Path 4a.
Side flow is repeated from AT-08-04.
Side flow is repeated from UC-08 extension 5a and SC-08 Alternative Path 5a.
Side flow is repeated from AT-08-05.
Side flow is repeated from UC-08 extension 6a and SC-08 Alternative Path 6a.
Side flow is repeated from AT-08-06.
Side flow is repeated from UC-08 extension 7a and SC-08 Alternative Path 7a.
Side flow is repeated from AT-08-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-08/SC-08/AT-08 flow behavior.
FR-013 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-08/SC-08/AT-08, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-08 under the updated criterion (clarification changes allowed).

## UC-09

User story is from the summary of UC-09, and is consistent with SC-09 main scenario narrative.
Main acceptance scenario is repeated from AT-09-01.
Main flow outcome (player selects a custom match game mode, system matches with opponent based on custom rules, match session is created and players begin gameplay) is repeated from SC-09 main narrative and AT-09-01 expected results.
Side flow is repeated from UC-09 extension 2a and SC-09 Alternative Path 2a.
Side flow is repeated from AT-09-02.
Side flow is repeated from UC-09 extension 3a and SC-09 Alternative Path 3a.
Side flow is repeated from AT-09-03.
Side flow is repeated from UC-09 extension 4a and SC-09 Alternative Path 4a.
Side flow is repeated from AT-09-04.
Side flow is repeated from UC-09 extension 5a and SC-09 Alternative Path 5a.
Side flow is repeated from AT-09-05.
Side flow is repeated from UC-09 extension 6a and SC-09 Alternative Path 6a.
Side flow is repeated from AT-09-06.
Side flow is repeated from UC-09 extension 7a and SC-09 Alternative Path 7a.
Side flow is repeated from AT-09-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-09/SC-09/AT-09 flow behavior.
FR-013 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-09/SC-09/AT-09, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-09 under the updated criterion (clarification changes allowed).

## UC-10

User story is from the summary of UC-10, and is consistent with SC-10 main scenario narrative.
Main acceptance scenario is repeated from AT-10-01.
Main flow outcome (player selects a tournament match game mode, system matches with opponent based on tournament rules, match session is created and players begin gameplay) is repeated from SC-10 main narrative and AT-10-01 expected results.
Side flow is repeated from UC-10 extension 2a and SC-10 Alternative Path 2a.
Side flow is repeated from AT-10-02.
Side flow is repeated from UC-10 extension 3a and SC-10 Alternative Path 3a.
Side flow is repeated from AT-10-03.
Side flow is repeated from UC-10 extension 4a and SC-10 Alternative Path 4a.
Side flow is repeated from AT-10-04.
Side flow is repeated from UC-10 extension 5a and SC-10 Alternative Path 5a.
Side flow is repeated from AT-10-05.
Side flow is repeated from UC-10 extension 6a and SC-10 Alternative Path 6a.
Side flow is repeated from AT-10-06.
Side flow is repeated from UC-10 extension 7a and SC-10 Alternative Path 7a.
Side flow is repeated from AT-10-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-10/SC-10/AT-10 flow behavior.
FR-013 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-10/SC-10/AT-10, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-10 under the updated criterion (clarification changes allowed).

## UC-11

User story is from the summary of UC-11, and is consistent with SC-11 main scenario narrative.
Main acceptance scenario is repeated from AT-11-01.
Main flow outcome (player selects a private match game mode, system generates a private lobby code, player shares code with opponent, opponent joins using code, match session is created and players begin gameplay) is repeated from SC-11 main narrative and AT-11-01 expected results.
Side flow is repeated from UC-11 extension 2a and SC-11 Alternative Path 2a.
Side flow is repeated from AT-11-02.
Side flow is repeated from UC-11 extension 3a and SC-11 Alternative Path 3a.
Side flow is repeated from AT-11-03.
Side flow is repeated from UC-11 extension 4a and SC-11 Alternative Path 4a.
Side flow is repeated from AT-11-04.
Side flow is repeated from UC-11 extension 5a and SC-11 Alternative Path 5a.
Side flow is repeated from AT-11-05.
Side flow is repeated from UC-11 extension 6a and SC-11 Alternative Path 6a.
Side flow is repeated from AT-11-06.
Side flow is repeated from UC-11 extension 7a and SC-11 Alternative Path 7a.
Side flow is repeated from AT-11-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-11/SC-11/AT-11 flow behavior.
FR-013 through FR-015 come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-11/SC-11/AT-11, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-11 under the updated criterion (clarification changes allowed).

## UC-12

Minor wording updates were made so the spec explicitly repeats the UC-12 lobby or matchmaking precondition and the main and alternative flow outcomes from the supporting scenario artifacts.

User story 1 (Save a Valid Pre-Match Loadout) is from the summary of UC-12, and is consistent with SC-12 main success scenario narrative.
Main acceptance scenario is repeated from AT-12-01.
Main flow outcome (player opens the pre-match powerup selection view, sees available powerups/descriptions/selection limits, confirms a valid loadout, and enters the match with the saved powerups available) is repeated from SC-12 main narrative and AT-12-01 expected results.

User story 2 (Correct Invalid Loadout Choices Before Match Start) is from the summary of UC-12, and is consistent with SC-12 alternative scenario narratives.
Side flow is repeated from UC-12 extension 3a and SC-12 Alternative Scenario 3a.
Side flow is repeated from AT-12-02.
Side flow is repeated from UC-12 extension 4a and SC-12 Alternative Scenario 4a.
Side flow is repeated from AT-12-03.

User story 3 (Recover From Temporary Save Failure) is from the summary of UC-12, and is consistent with SC-12 Alternative Scenario 5a.
Side flow is repeated from UC-12 extension 5a and SC-12 Alternative Scenario 5a.
Side flow is repeated from AT-12-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-12/SC-12/AT-12 flow behavior for pre-match view access, option display, loadout selection, rule validation, over-selection prevention, mode-restricted rejection, successful save, match-start availability, save-failure handling, and no false confirmation.
FR-002a, FR-003a, FR-007a, FR-007b, FR-011, FR-012, and FR-013 come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Pre-Match Powerup Option, Match Powerup Loadout, Loadout Validation Result, Loadout Save Outcome), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-12/SC-12/AT-12, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-12 under the updated criterion (clarification changes allowed).

## UC-13

Minor wording updates were made so the spec explicitly repeats the UC-13 powerup-selection step and the disconnected-client resynchronization flow that retains synchronization state until reconnect.

User story 1 (Activate an Eligible Powerup) is from the summary of UC-13, and is consistent with SC-13 main success scenario narrative.
Main acceptance scenario is repeated from AT-13-01.
Main flow outcome (player selects a powerup from the current in-match set, the system validates availability/timing/targeting, applies the effect to authoritative match state, updates affected clients, and gameplay continues) is repeated from UC-13 main flow, SC-13 main narrative, and AT-13-01 expected results.

User story 2 (Receive Clear Rejection for Invalid Activation Attempts) is from the summary of UC-13, and is consistent with SC-13 alternative scenario narratives.
Side flow is repeated from UC-13 extension 2a and SC-13 Alternative Scenario 2a.
Side flow is repeated from AT-13-02.
Side flow is repeated from UC-13 extension 3a and SC-13 Alternative Scenario 3a.
Side flow is repeated from AT-13-03.
Side flow is repeated from UC-13 extension 3b and SC-13 Alternative Scenario 3b.
Side flow is repeated from AT-13-04.

User story 3 (Stay Synchronized Through Temporary Disconnects) is from the summary of UC-13 extension 5a, and is consistent with SC-13 Alternative Scenario 5a.
Side flow is repeated from UC-13 extension 5a and SC-13 Alternative Scenario 5a.
Side flow is repeated from AT-13-05.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-015 map directly to UC-13/SC-13/AT-13 flow behavior for in-match selection from the player's active powerup set, availability/timing/target validation, successful authoritative application, client update propagation, rejection outcomes, unchanged state on rejection, corrected-target retry, retained synchronization state, and reconnect resynchronization.
FR-004a, FR-014a, FR-016, and FR-017 come from the clarification session and are valid additions per the updated validation criterion.

Key entities (In-Match Powerup Request, Powerup Eligibility State, Powerup Activation Outcome, Affected Match State, Reconnect Sync Snapshot), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-13/SC-13/AT-13, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-13 under the updated criterion (clarification changes allowed).

## UC-14

Minor wording updates were made so the spec explicitly repeats the UC-14 main success sequence and the extension `4a2` operational-alert behavior from the use case and scenario artifacts.

User story 1 (Spend a Powerup After a Successful Use) is from the summary of UC-14, and is consistent with SC-14 main scenario narrative.
Main acceptance scenario is repeated from AT-14-01.
Main flow outcome (player activates a powerup, the system verifies that a use remains, applies the effect to authoritative game state, decrements the remaining count, records the consumption event, and updates player interfaces with the new count) is now repeated explicitly from UC-14 main flow, SC-14 main narrative, and AT-14-01 expected results.
Zero-remaining-count success-path completion behavior is consistent with the UC-14 success end condition and AT-14-01 expected result that the count decreases correctly.

User story 2 (Keep Inventory Unchanged on Rejected Use) is from the summary of UC-14 extension behavior, and is consistent with SC-14 alternative scenario narratives.
Side flow is repeated from UC-14 extension 2a and SC-14 Alternative Scenario 2a.
Side flow is repeated from AT-14-02.
Side flow is repeated from UC-14 extension 3a and SC-14 Alternative Scenario 3a.
Side flow is repeated from AT-14-04.

User story 3 (Resolve Partial Failures Without Silent Mismatch) is from the summary of UC-14 extension 4a, and is consistent with SC-14 Alternative Scenario 4a.
Side flow is repeated from UC-14 extension 4a and SC-14 Alternative Scenario 4a.
Side flow is repeated from AT-14-03.
Operational-alert behavior is now repeated explicitly from UC-14 extension 4a2 and SC-14 Alternative Scenario 4a.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-14/SC-14/AT-14 flow behavior for remaining-use verification, successful effect application, decrement, match-log recording, updated count visibility, exhausted-powerup rejection, apply-time validation rejection, rollback-based partial-failure recovery, player-visible recovery outcome, and operational failure handling.
FR-011 comes from the clarification and validation pass as an at-most-once safeguard for duplicate delivery or retry behavior and is a valid addition under the updated validation criterion.

Key entities (Remaining Powerup Count, Powerup Consumption Event, Consumption Finalization Outcome, Recovery Incident), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-14/SC-14/AT-14, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-14 under the updated criterion (clarification changes allowed).

## UC-15

Minor wording updates were made so the spec explicitly repeats the UC-15 structured powerup-event emission step in the main success flow and the reconnect resynchronization step in extension `3a`.

User story 1 (Understand a Successful Powerup Outcome Immediately) is from the summary of UC-15, and is consistent with SC-15 main scenario narrative.
Main acceptance scenario is repeated from AT-15-01.
Main flow outcome (player activates a powerup, the authoritative system applies the effect, emits a structured powerup feedback event, the client shows a clear message naming the powerup and effect, affected UI elements update, and the event is recorded in in-match history) is now repeated explicitly from UC-15 main flow, SC-15 main narrative, and AT-15-01 expected results.

User story 2 (Recover Missed Feedback After a Temporary Disconnect) is from the summary of UC-15 extension 3a, and is consistent with SC-15 Alternative Scenario 3a.
Side flow is repeated from UC-15 extension 3a and SC-15 Alternative Scenario 3a.
Side flow is repeated from AT-15-02.
The reconnect-time authoritative-summary clarification narrows how missed feedback is shown after resynchronization, but it remains congruent with the use-case intent that the player receives the missed outcome after reconnect.

User story 3 (Stay Informed When Feedback Details Are Imperfect) combines the remaining UC-15 extension behavior and is consistent with SC-15 alternative scenario narratives.
Side flow is repeated from UC-15 extension 4a and SC-15 Alternative Scenario 4a.
Side flow is repeated from AT-15-03.
Side flow is repeated from UC-15 extension 2a and SC-15 Alternative Scenario 2a.
Side flow is repeated from AT-15-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-014 map directly to UC-15/SC-15/AT-15 flow behavior for successful feedback generation, powerup/effect naming, affected UI updates, history capture, reconnect recovery, partial-effect clarity, malformed-payload fallback, authorized visibility, and authoritative event ordering.
FR-001a, FR-002a, and FR-013a come from the clarification and validation pass as explicit structured-event emission, directly affected participant visibility, and non-affected participant messaging constraints, and are valid additions under the updated validation criterion.

Key entities (Powerup Feedback Outcome, Affected Match View, Partial Effect Detail, Fallback Correction, History Entry), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-15/SC-15/AT-15, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-15 under the updated criterion (clarification changes allowed).

## UC-16

Minor wording updates were made so the spec explicitly repeats the UC-16 validate/apply/broadcast/display/continue main flow, the reconnect recovery flow in extension `3a`, and the visibility outcome in extensions `4a` and `2a`.

User story 1 (See Opponent Powerups As They Happen) is from the summary of UC-16, and is consistent with SC-16 main scenario narrative.
Main acceptance scenario is repeated from AT-16-01.
Main flow outcome (an opponent activates a powerup, the authoritative match flow accepts and applies the effect, the resulting usage notice is delivered to the other connected players in the match, each receiving client shows who used the powerup and what effect occurred, and play continues with shared understanding of the updated match state) is now repeated explicitly from UC-16 main flow, SC-16 main narrative, and AT-16-01 expected results.

User story 2 (Recover Missed Opponent Usage After Reconnect) is from the summary of UC-16 extension 3a, and is consistent with SC-16 Alternative Scenario 3a.
Side flow is repeated from UC-16 extension 3a and SC-16 Alternative Scenario 3a.
Side flow is repeated from AT-16-02.
The reconnect-time-summary clarification narrows the use-case wording that the system queues or replays missed events, but it remains congruent with the use-case intent that the disconnected player regains awareness of the missed opponent usage after reconnect.

User story 3 (Keep Opponent Usage Visible in Degraded or Rejected Cases) combines the remaining UC-16 extension behavior and is consistent with SC-16 alternative scenario narratives.
Side flow is repeated from UC-16 extension 4a and SC-16 Alternative Scenario 4a.
Side flow is repeated from AT-16-03.
Side flow is repeated from UC-16 extension 2a and SC-16 Alternative Scenario 2a.
Side flow is repeated from AT-16-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-16/SC-16/AT-16 flow behavior for successful opponent-use visibility, actor/effect identification, aligned shared match state, reconnect recovery, text fallback, rejected-activation suppression, audience scoping, and opponent inventory visibility constraints.
FR-004a comes from the clarification session as an explicit rapid-sequence notice-ordering rule and is a valid addition under the updated validation criterion.

Key entities (Opponent Powerup Usage Notice, Powerup Activation Outcome, Reconnect Usage Summary, Receiving Match View, Fallback Usage Notice), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-16/SC-16/AT-16, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-16 under the updated criterion (clarification changes allowed).

## UC-17

User story is from the summary of UC-17, and is consistent with SC-17 main scenario narrative.
Main acceptance scenario is repeated from AT-17-01.
Main flow outcome (eligible registered user creates a private lobby, a unique lobby ID and secure invite code/link are generated, the creator is assigned as host, and the lobby is not publicly listed) is repeated from SC-17 main narrative and AT-17-01 expected results.
Side flow is repeated from UC-17 extension 2a and SC-17 Alternative Path 2a.
Side flow is repeated from AT-17-02.
Side flow is repeated from UC-17 extension 3a and SC-17 Alternative Path 3a.
Side flow is repeated from AT-17-03.
Side flow is repeated from UC-17 extension 4a and SC-17 Alternative Path 4a.
Side flow is repeated from AT-17-04.
Side flow is repeated from UC-17 extension 5a and SC-17 Alternative Path 5a.
Side flow is repeated from AT-17-05.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-17/SC-17/AT-17 flow behavior.

Key entities (PrivateLobby, LobbySettings, InviteCredential, LobbyParticipant), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-17/SC-17/AT-17, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-17 under the updated criterion (clarification changes allowed).

## UC-18

I inspected the use case file at `UCs/UC-18.md` (Join Public Lobby). There is no corresponding spec directory under `specs/` (e.g. `specs/018-*/spec.md`) to validate against the use-case artifact.

Because the formal `spec.md` for UC-18 is missing, I cannot confirm that the spec repeats the UC flows nor verify functional-requirement congruence against an official spec document.

Suggested minimum spec contents to author before a full validation can pass:

- A `spec.md` that restates the main success flow (matchmaking request, lobby selection, realtime connect, auth, slot assignment, lobby-state sync) and the listed extensions (no-lobby found, lobby became full, realtime/auth failures, late-join policy).
- Explicit functional requirements (FRs) covering: matchmaking request/criteria, lobby selection rules (capacity/region/ELO), realtime connection and authentication flows, slot assignment semantics, lobby-state synchronization payloads, late-join policy, and retry/auto-create behavior when no lobby exists.
- Data model describing `PublicLobby`, `MatchmakingRequest`, `LobbySlot`, and `LobbyState` with required fields used by contracts and realtime sync.
- OpenAPI contracts for the matchmaking/lobby endpoints and schema for success/error responses (including 429/retry and clear error codes for no-available-lobby and auth failures).
- Realtime event shape docs for lobby join/left/state-sync and `recoverable` flags for transient errors.
  OpenAPI contracts for the matchmaking/lobby endpoints and schema for success/error responses (including 429/retry and clear error codes for no-available-lobby and auth failures) are recommended.

I located `specs/018-join-public-lobby/spec.md` and compared it to the use case at `UCs/UC-18.md`.

- The spec restates the main success scenario (matchmaking request, lobby selection, realtime connect, auth, slot assignment, lobby-state sync) and enumerates the extensions (no-lobby found, lobby became full, realtime/auth failures, late-join policy). The acceptance scenarios align with the UC flows.
- The spec contains explicit functional requirements (`FR-001`..`FR-009`) that map to the use case flows and edge cases; these FRs are congruent with the UC-18 behavior.
- The spec includes a minimal data model and success criteria (`SC-001`..`SC-004`) suitable for acceptance verification and performance targets.

Minor recommendations (non-blocking):

- Add machine-readable OpenAPI contracts in `specs/018-join-public-lobby/contracts/` for the matchmaking and lobby endpoints so consumers and contract tests can be generated.
- Add a `realtime-events.md` describing lobby join/leave/state-sync event shapes and a `recoverable` flag for transient sync errors.
- Verify that `ATs/AT-18.md` and `SCs/SC-18.md` are present and referenced by the spec (CR-006 maps to those artifacts); if missing, add traceability links.

Validation result: pass for UC-18 under the updated criterion (clarification changes allowed). The spec repeats the UC flows and the FRs are congruent; implement the minor recommendations before running automated contract/test generation.

## UC-19

I located `specs/019-invite-friends/spec.md` and compared it to the use case at `UCs/UC-19.md`.

- The spec restates the main success scenario (inviter selects friends, sends invites, invitee receives notification, accepts and joins the lobby via realtime connect) and enumerates the extensions (duplicate/in-flight invites, offline queued invites, invite expiration, capacity/permission denial, realtime/auth failures). Acceptance tests align to the UC flows.
- Functional requirements FR-001..FR-010 (invite UI, friend list/selection, duplicate-prevention, notification delivery, capacity/permission checks, accept+join flow, queued offline invites, expiration/reservation semantics, inviter authorization, recovery/retry paths) are present and map to the UC flows.
- Data model entries (Invitation, InviteStatus/expiration, LobbySlot, InviteeDecision) and key entities are present and traceable to the FRs.

Minor recommendations (non-blocking):

- Add machine-readable OpenAPI contracts under `specs/019-invite-friends/contracts/` for invite endpoints and clear 4xx/429 responses.
- Add `realtime-events.md` describing invite/accept/join event shapes and a `recoverable` flag for transient failures.
- Verify traceability links from ATs/SCs to the spec (if missing).

Validation result: pass for UC-19 (spec repeats UC flows and FRs are congruent; implement minor recommendations before automated contract/test generation).

## UC-20

I located `specs/020-invite-spectate/spec.md` and compared it to the use case at `UCs/UC-20.md`.

- The spec restates the main success scenario (active-match participant opens invite flow, selects friends, system sends spectate invites, invitee accepts and joins as spectator with input disabled) and enumerates the extensions (offline queued invites, invite expiration, spectator capacity reached, realtime failures, blocked spectator input). Acceptance scenarios align with the UC flows.
- Functional requirements FR-001..FR-018 (invite UI, friend list/presence, queued offline invites with 24h expiry, capacity check at acceptance, realtime connect+state-sync, spectator input blocking, permission gating) are present and map to the UC flows.
- Key entities (SpectateInvite, SpectatorSession, SpectatorPresence) and assumptions (spectator-cap=10, invites expire after 24h, offline invites queued) are present and traceable to the FRs.

Minor recommendations (non-blocking for spec-level; blocking for full contract validation):

- Add machine-readable OpenAPI contracts under `specs/020-invite-spectate/contracts/` for the invite endpoints and acceptance flows (clear 4xx/429 error shapes). Note: the `contracts/` directory is currently absent which prevents contract-level automated validation.
- Add `realtime-events.md` documenting spectate-invite lifecycle events (`spectate_invite.sent`, `spectate_invite.delivered`, `spectate_invite.failed`, `spectate_invite.accepted`, `spectate_invite.join_failed`) including `retryable`/`recoverable` flags and payload schemas.
- Add an explicit offline-queue TTL and delivery semantics to plan/tasks (24h is mentioned in FR-014 but should be enforced in plan/tasks and contracts), a deterministic retry/backoff policy for notification delivery and join retries, and observability metrics (invite delivery rate, queued-deliveries, capacity-rejections) to support operational monitoring.
- Verify traceability links to `ATs/AT-20.md` and `SCs/SC-20.md` as required by CR-006.

Validation result: pass for UC-20 at the specification level (spec repeats UC flows and FRs are congruent). Full contract-level validation is blocked because `specs/020-invite-spectate/contracts/` is missing; add contracts and realtime event docs, then re-run contract checks.

## UC-21

I located `specs/021-friends-list/spec.md` and compared it to the use case at `UCs/UC-21.md`.

- The spec restates the main success scenario (player opens Friends, views list with username and presence, sends a friend request, recipient accepts, friendship is created and synchronized) and enumerates the extensions (user not found, duplicate-add, decline, expire, service unavailable, remove friend). Acceptance scenarios align with the UC flows and `ATs/AT-21.md`.
- Functional requirements FR-001..FR-018 (authentication required, view/search/add/remove friends, validate existence, prevent add-self, prevent duplicates, send notifications, accept/decline flows, sync on acceptance, expire requests after 7 days, remove friend behavior, max friends size) are present and map directly to the use case steps.
- Clarifications captured in the spec (only registered users may send/receive requests, maximum friends list size = 500, request expiry = 7 days) resolve open issues from the use case and are valid additions under the project's clarification policy.
- Key entities (`FriendRequest`, `Friendship`, `FriendPresence`), assumptions (guest restriction, 500 max, 7-day expiry), and dependencies (Identity service, Friends service, Notification service, Realtime server) are declared and traceable to FRs and the UC flows.

Minor recommendations (non-blocking):

- Add explicit traceability links to `ATs/AT-21.md` and `SCs/SC-21.md` in the `spec.md` or `checklists/requirements.md` to satisfy CR-006 automated traceability checks.
- Add performance/observability hooks (invite delivery latency, friends-list load latency, sync success) to support SC-001..SC-005 verification tasks.

Validation result: pass for UC-21 at the specification level (spec repeats UC flows and FRs are congruent; clarifications are allowed and accepted).

## UC-22

I located `specs/022-spectator-chain-view/spec.md` and compared it to the use case at `UCs/UC-22.md`.

- The spec restates the main success scenario (spectator opens the Chain view, receives an authoritative snapshot, sees the chain in chronological order with the most recent entry highlighted, and receives real-time appends) and enumerates the extensions (mid-match joins with loading snapshot, long-chain pagination/collapse, desync/resync, restricted-visibility during live play, server errors). Acceptance scenarios align with the UC flows and `ATs/AT-22.md`.
- Functional requirements FR-001..FR-011 (spectator chain access, recent-entry visual distinction, real-time updates, loading state for snapshots, no-partial-view guarantees, pagination/collapse threshold, desync detection+snapshot recovery, restricted-mode hiding with post-match availability, clear error + safe fallback, spectator UI immutability with respect to match state, evidence-on-demand) are present and map directly to the UC flows.
- Clarifications captured in the spec (spectator visibility rules for restricted modes, default name-only display with evidence-on-demand, 50-entry collapse threshold, guest and registered spectator roles allowed) resolve open issues from the use case and are valid additions under the project's clarification policy.

Minor recommendations (non-blocking at the spec level, but useful for downstream contract/implementation work):

- Add explicit traceability links to `ATs/AT-22.md` and `SCs/SC-22.md` in the `spec.md` or `checklists/requirements.md` to satisfy CR-006 automated traceability checks.
- Add a `contracts/` directory with machine-readable API shapes for the initial snapshot endpoint and the incremental realtime events (names, position, evidence reference, timestamps). This will enable contract-level automated validation and reduce integration risk.
- Document realtime event names and delivery semantics (e.g., `chain.snapshot`, `chain.append`, `chain.resync_requested`) and required idempotency/dedup guarantees for clients to avoid duplicates on reconnect.
- Clarify whether evidence-on-demand requires a separate protected endpoint (authorization) or can be embedded as-expansion payloads on demand; add expected payload size limits for evidence to the spec to inform UI/transport decisions.

Key entities (`Chain Entry`, `Chain Snapshot`, `Chain Link Evidence`, `Spectator Permission Rule`, `Spectator Chain View State`) and assumptions (server-authoritative chain, snapshot + incremental updates, 50-entry collapse threshold) are present and traceable to FRs and the UC flows.

The success criteria are measurable and aligned to performance and correctness goals in the spec (SC-001..SC-005).

Validation result: pass for UC-22 at the specification level (spec repeats UC flows and FRs are congruent; clarification-derived changes are acceptable). Ensure the recommended contract and realtime-event docs are added before running automated contract checks.

## UC-23

User story is from the summary of UC-23 (lobby chat), and is consistent with the SC-23 main scenario narrative in `specs/023-lobby-chat/spec.md`.
Main acceptance scenarios (send/receive messages, validation rejection, moderation blocking, rate-limit cooldown, reconnect retry/queue, late-join history load, and lobby-to-match lock behavior) are repeated from the use case acceptance scenarios and AT-style descriptions present in the spec.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid). Specifically:

- FR-001 through FR-012 map directly to UC-23/SC-23/AT-23 flow behavior for message send/receive, server-authoritative ordering, validation, moderation, rate-limiting, identity/timestamp association, reconnect/resend, history load, retention, and chat lock at match start.

Key entities (Lobby Message, Lobby Chat Stream, Chat Policy, Chat Participation State), assumptions, and dependencies are explicitly declared and align with the flows and acceptance scenarios in the use case.

The success criteria (SC-001..SC-005) are measurable and consistent with the use case expectations (latency, ordering, blocking correctness, history load performance, and usability first-attempt success) and do not conflict with the flows.

Validation result: pass for UC-23 under the updated criterion (clarification changes allowed).

## UC-24

User story is from the summary of UC-24 (direct messages), and is consistent with the SC-24 main scenario narrative in `specs/024-direct-messages/spec.md`.
Main acceptance scenarios (open friend thread, load history, send valid message, online/offline delivery, validation rejection, moderation blocking, storage failure handling, and local-thread deletion) are repeated from the use case acceptance scenarios and the spec.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid). Specifically:

- FR-001 through FR-019 map directly to UC-24/SC-24/AT-24 flow behavior for friend-only messaging, server-authoritative history ordering, validation, moderation, persistent storage for offline delivery, duplicate suppression, storage-failure semantics, local-thread deletion scope, retention, and recording of moderation events.

Key entities (Direct Message Thread, Direct Message, Message Delivery State, Messaging Permission State), assumptions (friend-only eligibility, 12-month retention, guest restriction), and dependencies (auth, friends relation, storage) are explicitly declared and align with the flows and acceptance scenarios in the use case.

The success criteria (SC-001..SC-005) are measurable and consistent with the use case expectations (history load and delivery latency, correctness of storage and duplicate suppression, offline delivery availability) and do not conflict with the flows.

Minor recommendations (non-blocking):

- Add explicit contract shapes in `specs/024-direct-messages/contracts/` for history retrieval and send endpoints to support contract tests and CI gating.
- Document idempotency/dedupe keys and canonical header or body fields to ensure duplicate suppression tests can be authored and automated.
- Add an observability/metrics task to capture message storage failures, moderation blocks, and delivery-latency samples to support SC evidence collection.

Validation result: pass for UC-24 at the specification level (spec repeats UC flows and FRs are congruent; clarification-derived changes are acceptable). Implement the recommended contract and metrics docs before running automated contract/CI checks.

## UC-25

Minor wording updates were made so the spec explicitly repeats both UC-25 trigger paths (first ranked entry and competitive profile view) and the temporary-storage extension behavior without losing the clarification-derived ranked-entry blocking rule.

User story 1 (Start Competitive Tracking With a Persistent Rating) is from the summary of UC-25, and is consistent with SC-25 main scenario narrative.
Main acceptance scenario is repeated from AT-25-01.
Main flow outcome (the player enters ranked mode for the first time or requests the competitive profile, the system checks for an existing ELO, assigns a baseline when none exists, stores it with the account, and displays the current ELO in profile, queue, or match context) is now repeated explicitly from UC-25 main flow, SC-25 main narrative, and AT-25-01 expected results.

User story 2 (Keep Existing Rating Continuity) is from the summary of UC-25 extension 2a, and is consistent with SC-25 Alternative Scenario 2a.
Side flow is repeated from UC-25 extension 2a and SC-25 Alternative Scenario 2a.
Side flow is repeated from AT-25-02.

User story 3 (Prevent Misleading Ranked Tracking When ELO Cannot Be Used) combines the remaining UC-25 extension behavior and is consistent with SC-25 alternative scenario narratives.
Side flow is repeated from UC-25 extension 4a and SC-25 Alternative Scenario 4a.
Side flow is repeated from AT-25-03.
Side flow is repeated from UC-25 extension 1a and SC-25 Alternative Scenario 1a.
Side flow is repeated from AT-25-04.
The clarification-derived ranked-entry blocking rule narrows the ranked-access behavior during temporary storage failure, but it remains congruent with the use-case intent that no usable persistent ELO is available until storage succeeds.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-25/SC-25/AT-25 flow behavior for first-time ELO checks, baseline assignment, persistence, display, existing-rating retrieval, duplicate-initialization prevention, temporary-unavailable warnings, unresolved-persistence handling, recovery after temporary failure, and guest restriction.
FR-011a (block ranked entry while first-time ELO persistence is unresolved), FR-013 (limit visibility to the player's own competitive contexts), and FR-014 (keep later ELO updates out of scope) come from the clarification and validation pass and are valid additions under the updated validation criterion.

Key entities (Competitive Rating Record, Competitive Rating Request, Competitive Eligibility State, Competitive Rating Display State), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-25/SC-25/AT-25, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-25 under the updated criterion (clarification changes allowed).

## UC-26

Minor wording updates were made so the spec explicitly repeats the UC-26 main success sequence from authoritative match finalization through current-ELO retrieval, delta calculation, profile persistence, and post-match display.

User story 1 (Apply Fair Rating Changes After Ranked Results) is from the summary of UC-26, and is consistent with SC-26 main scenario narrative.
Main acceptance scenario is repeated from AT-26-01.
Main flow outcome (the game server finalizes a valid ranked result, the rating service retrieves current ELO values, computes expected outcomes and rating deltas, the system applies increases or decreases, stores updated ELO values in player profiles, and players see post-match rating changes) is now repeated explicitly from UC-26 main flow, SC-26 main narrative, and AT-26-01 expected results.
The clarification-derived self-only post-match visibility rule narrows display scope, but it remains congruent with the use-case intent that each player can see their rating change and new ELO after the match.

User story 2 (Protect Rating Integrity When Finality or Storage Is Uncertain) combines the UC-26 alternative flows for invalidation and persistence failure, and is consistent with SC-26 alternative scenario narratives.
Side flow is repeated from UC-26 extension 1a and SC-26 Alternative Scenario 1a.
Side flow is repeated from AT-26-02.
Side flow is repeated from UC-26 extension 5a and SC-26 Alternative Scenario 5a.
Side flow is repeated from AT-26-03.
The clarification-derived rollback rule for mid-processing invalidation and whole-match hold on missing participant rating state narrow failure handling, but they remain congruent with the use-case intent that incorrect or partial rating updates must not be left as final.

User story 3 (Handle New or Provisional Ranked Participants Correctly) is from the summary of UC-26 extension 2a, and is consistent with SC-26 Alternative Scenario 2a.
Side flow is repeated from UC-26 extension 2a and SC-26 Alternative Scenario 2a.
Side flow is repeated from AT-26-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-011 and FR-013 map directly to UC-26/SC-26/AT-26 flow behavior for finalized-result gating, current-rating retrieval, standard and provisional rating-policy application, outcome-driven increases/decreases, persistence, post-match display, invalidation withholding, pending-status messaging, failed-write retry, no silent data loss, and successful pending-update completion.
FR-012 (at-most-once application), FR-014 (whole-match hold when any participant rating state is unavailable), FR-015 (match-participant-only update scope), and FR-016 (operational incident recording) come from the clarification and validation pass and are valid additions under the updated validation criterion.
FR-008a comes from the clarification session as explicit rollback or neutralization behavior when invalidation happens after writes have already started, and is a valid addition under the updated validation criterion.

Key entities (Ranked Match Rating Update, Participant Rating State, Post-Match Rating Presentation, Rating Reconciliation Item), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-26/SC-26/AT-26, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-26 under the updated criterion (clarification changes allowed).

## UC-27

Minor wording updates were made so the spec explicitly repeats the UC-27 trigger and main success sequence where opening the match roster or participant panel causes the system to request current rating data for match participants and then display the available rating context.

User story 1 (Compare Opponent Skill Context In Match) is from the summary of UC-27, and is consistent with SC-27 main success scenario narrative.
Main acceptance scenario is repeated from AT-27-01.
Main flow outcome (the player opens the match roster or in-game participant panel, the system requests current rating data for match participants, the rating service returns available values, and the interface shows each opponent's allowed rating context next to the correct participant name) is now repeated explicitly from UC-27 main flow, SC-27 main narrative, and AT-27-01 expected results.
The clarification-derived rule that exact opponent ELO appears only in ranked modes narrows the UC open issue around casual-mode visibility, but it remains congruent with the use-case intent that players see permitted competitive context in the match interface.

User story 2 (Recognize Provisional Or Unrated Opponents) is from the summary of UC-27 extension 3a, and is consistent with SC-27 Alternative Scenario 3a.
Side flow is repeated from UC-27 extension 3a and SC-27 Alternative Scenario 3a.
Side flow is repeated from AT-27-02.

User story 3 (Handle Restricted Or Unavailable Rating Displays Clearly) combines the remaining UC-27 extension behavior and is consistent with SC-27 alternative scenario narratives.
Side flow is repeated from UC-27 extension 4a and SC-27 Alternative Scenario 4a.
Side flow is repeated from AT-27-04.
Side flow is repeated from UC-27 extension 2a and SC-27 Alternative Scenario 2a.
Side flow is repeated from AT-27-03.
The clarification-derived `rating hidden` restricted display rule and automatic-plus-manual retry recovery rule narrow policy and recovery behavior, but they remain congruent with the use-case intent that the player receives only policy-permitted rating context and clear retry behavior when retrieval is temporarily unavailable.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-011 and FR-013 map directly to UC-27/SC-27/AT-27 flow behavior for roster or panel access, participant rating retrieval, exact display where permitted, provisional or unrated labeling, restricted policy display, temporary-unavailable notice, retry refresh, correct participant-to-rating alignment, and read-only viewing scope.
FR-012 (allow any validated current-match participant to see only policy-permitted opponent context when the match allows that access) and FR-014 (operational failure recording without exposing hidden values) come from the clarification and validation pass and are valid additions under the updated validation criterion.

Key entities (Match Participant Rating View, Rating Visibility Policy, Participant Rating Status, Rating Retrieval Attempt), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-27/SC-27/AT-27, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-27 under the updated criterion (clarification changes allowed).

## UC-28

Minor wording updates were made so the spec explicitly repeats the UC-28 main-flow connection-constraint step and the extension `5a1` retry behavior after returning selected players to queue.

User story 1 (Find a Balanced Ranked Opponent) is from the summary of UC-28, and is consistent with SC-28 main scenario narrative.
Main acceptance scenario is repeated from AT-28-01.
Main flow outcome (player enters ranked queue, matchmaking retrieves rating and queue constraints, searches within acceptable ELO range and compatible connection constraints, selects a balanced opponent set, creates the match session, and notifies and moves players into the match) is now repeated explicitly from UC-28 main flow, SC-28 main narrative, and AT-28-01 expected results.

User story 2 (Keep Searching When No Initial Opponent Fits) is from the summary of UC-28 extension 3a, and is consistent with SC-28 Alternative Scenario 3a.
Side flow is repeated from UC-28 extension 3a and SC-28 Alternative Scenario 3a.
Side flow is repeated from AT-28-02.
Timeout-without-match behavior is repeated from SC-28 Alternative Scenario 3a and AT-28-02 expected results.

User story 3 (Match Provisional or Unrated Players Fairly) is from the summary of UC-28 extension 2a, and is consistent with SC-28 Alternative Scenario 2a.
Side flow is repeated from UC-28 extension 2a and SC-28 Alternative Scenario 2a.
Side flow is repeated from AT-28-03.
The clarification-derived preference for provisional opponents first narrows the provisional policy, but it remains congruent with the use-case intent that provisional or unrated players are matched under provisional rules rather than standard established-only logic.

User story 4 (Recover Cleanly When Match Creation Fails) is from the summary of UC-28 extension 5a, and is consistent with SC-28 Alternative Scenario 5a.
Side flow is repeated from UC-28 extension 5a and SC-28 Alternative Scenario 5a.
Side flow is repeated from AT-28-04.
Return-to-queue and retry behavior is now repeated explicitly from UC-28 extension 5a1, SC-28 Alternative Scenario 5a, and AT-28-04 expected results.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-008 and FR-010 through FR-011 map directly to UC-28/SC-28/AT-28 flow behavior for ranked queue entry, rating-context retrieval, search within active ELO band and compatibility constraints, balanced opponent selection, match creation, widening search behavior, timeout-without-match handling, provisional matchmaking, player notification, and failed-creation recovery.
FR-004a, FR-008a, FR-009, and FR-012 through FR-016 come from the clarification and validation pass as connection-quality priority within the active ELO band, provisional-opponent preference, no invented established-rating treatment, duplicate-assignment prevention, availability-change recovery, no-rating-mutation match formation scope, operational review recording, and consistent queue-state messaging, and are valid additions under the updated validation criterion.

Key entities (Ranked Queue Entry, Matchmaking Band, Match Candidate, Match Assignment Outcome), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-28/SC-28/AT-28, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-28 under the updated criterion (clarification changes allowed).

## UC-29

No spec changes were required during this validation pass because the current spec already repeats the UC-29 information and flows clearly.

User story 1 (Compare Top Competitive Standings) is from the summary of UC-29, and is consistent with SC-29 main scenario narrative.
Main acceptance scenario is repeated from AT-29-01.
Main flow outcome (player opens the leaderboard, the system retrieves ordered entries by ranking policy, shows top-ranked players with summary stats, highlights the requesting player's rank when available, and supports browsing or filtering global, regional, or seasonal views) is repeated from UC-29 main flow, SC-29 main narrative, and AT-29-01 expected results.

User story 2 (See My Own Standing In Context) is from the summary of UC-29 extension 4a, and is consistent with SC-29 Alternative Scenario 4a.
Side flow is repeated from UC-29 extension 4a and SC-29 Alternative Scenario 4a.
Side flow is repeated from AT-29-03.
The clarification-derived distinction that only signed-in players receive personalized own-rank context narrows visibility rules, but it remains congruent with the use-case intent that the requesting player sees highlighted or separate rank context when available.

User story 3 (Recover From Empty Or Failed Leaderboard Views) combines the remaining UC-29 extension behavior and is consistent with SC-29 alternative scenario narratives.
Side flow is repeated from UC-29 extension 2a and SC-29 Alternative Scenario 2a.
Side flow is repeated from AT-29-02.
Side flow is repeated from UC-29 extension 5a and SC-29 Alternative Scenario 5a.
Side flow is repeated from AT-29-04.
The clarification-derived automatic-plus-manual retry rule narrows the failure recovery behavior, but it remains congruent with the use-case requirement that the system offers retry when leaderboard retrieval fails.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-008 and FR-010 map directly to UC-29/SC-29/AT-29 flow behavior for leaderboard access, ordered retrieval, summary-stat display, view switching, own-rank highlighting or separate rank display, stale-data avoidance, retry recovery, empty-state handling, and traceability.
FR-001b, FR-005a, FR-005c, FR-009, FR-009a, and FR-009b come from the clarification and validation pass as explicit visible leaderboard fields, combined automatic-plus-manual retry behavior, retry-overlap consistency, read-only public leaderboard access, signed-in own-rank gating, and admin scope limits, and are valid additions under the updated validation criterion.

Key entities (Leaderboard View, Leaderboard Entry, Own-Rank Context, Leaderboard Retrieval Outcome), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-29/SC-29/AT-29, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-29 under the updated criterion (clarification changes allowed).

## UC-30

User story 1 (Start Solo Practice Challenge) is from the summary of UC-30, and is consistent with SC-30 main scenario narrative.
Main acceptance scenario is repeated from AT-30-01.
Main flow outcome (single-player practice starts with random Start/End players and active attempt state) is repeated from SC-30 main narrative and AT-30-01 expected results.
User story 2 (Build and Complete Connection Chain) is from the summary of UC-30, and is consistent with SC-30 main scenario narrative.
Main flow valid-submission progression behavior is repeated from AT-30-02 and AT-30-03.
Completion outcome (challenge completion with step count and known shortest-path length) is repeated from SC-30 main narrative and AT-30-04 expected results.
Progress-display behavior is repeated from AT-30-09.
Rejected-submission step-count behavior is repeated from AT-30-10.
User story 3 (Handle Invalid Inputs and Exit Safely) is from the summary of UC-30, and is consistent with SC-30 alternative scenario narratives.
Side flow is repeated from UC-30 extension 5a and SC-30 Alternative Scenario 5a.
Side flow is repeated from AT-30-05.
Side flow is repeated from UC-30 extension 4a and SC-30 Alternative Scenario 4a.
Side flow is repeated from AT-30-06.
Side flow is repeated from UC-30 extension 1a and SC-30 Alternative Scenario 1a.
Side flow is repeated from AT-30-07.
Side flow is repeated from UC-30 extension 2a and SC-30 Alternative Scenario 2a.
Side flow is repeated from AT-30-08.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-30/SC-30/AT-30 flow behavior for attempt start, valid-chain progression, completion handling, invalid/unrecognized rejection behavior, and exit behavior.
FR-013 through FR-017 (automatic startup retries with stable failure state, session-only attempt retention, shortest-path reveal only after completion, no repeated-player submissions, and 15-second startup graceful-failure behavior) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Practice Challenge, Practice Attempt, Connection Submission, Connection Chain), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-30/SC-30/AT-30, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-30 under the updated criterion (clarification changes allowed).

## UC-31

User story 1 (View Step Count After Completion) is from the summary of UC-31, and is consistent with SC-31 main scenario narrative.
Main acceptance scenario is repeated from AT-31-01.
Main flow outcome (solo player completes a valid solution and sees total labeled step count) is repeated from SC-31 main narrative and AT-31-01 expected results.
Step-count correctness behavior is repeated from AT-31-02.
Immediate post-completion availability behavior is repeated from AT-31-03.
Read-only repeated-view consistency behavior is repeated from AT-31-04.
User story 2 (Get Clear Feedback When Step Count Is Unavailable) is from the summary of UC-31, and is consistent with SC-31 Alternative Scenario 1a.
Side flow is repeated from UC-31 extension 1a and SC-31 Alternative Scenario 1a.
Side flow is repeated from AT-31-05.
Step-count display clarity behavior is repeated from AT-31-06.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-009 map directly to UC-31/SC-31/AT-31 flow behavior for request handling, stored-solution retrieval, step calculation/display, correctness, immediate same-session availability, unavailable handling, and read-only repeated-view consistency.
FR-010 through FR-013 (500ms normal-condition display target, automatic bounded retry when data is briefly unavailable, unavailable result after retry exhaustion, and 1-second maximum retry window) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Completed Solution Attempt, Solution Step Count, Step Availability State), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-31/SC-31/AT-31, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-31 under the updated criterion (clarification changes allowed).

## UC-32

User story 1 (Validate Correct Step) is from the summary of UC-32, and is consistent with SC-32 main scenario narrative.
Main acceptance scenario is repeated from AT-32-01.
Main flow outcome (step validated as legitimate teammate connection and continuation allowed) is repeated from SC-32 main narrative and AT-32-01 expected results.
Multiple-step validation behavior is repeated from AT-32-02.
User story 2 (Reject Incorrect Step Without Progress Loss) is from the summary of UC-32, and is consistent with SC-32 Alternative Scenario 3a.
Side flow is repeated from UC-32 extension 3a and SC-32 Alternative Scenario 3a.
Side flow is repeated from AT-32-03.
Invalid step non-advancement behavior is repeated from AT-32-04.
User story 3 (Cancel Submission Cleanly) is from the summary of UC-32, and is consistent with SC-32 Alternative Scenario 1a.
Side flow is repeated from UC-32 extension 1a and SC-32 Alternative Scenario 1a.
Side flow is repeated from AT-32-05.
Clear feedback behavior is repeated from AT-32-06.
Database-backed validation behavior is repeated from AT-32-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-32/SC-32/AT-32 flow behavior for submission, validation against teammate data, accept/reject outcomes, chain progression, unchanged-state on rejection/cancel, clear feedback, and database-backed validation.
FR-001a (block unrecognized player submission), FR-002a (apply match-specific teammate-rule profile), FR-011 (profile-qualified validation outcome matching), FR-013 (unrecognized-player guidance), FR-014 (1-second 95th-percentile feedback target), FR-015/FR-016 (2-second auto-retry for temporary unavailability with manual resubmit guidance), and FR-017 (visible teammate-rule profile display) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Active Challenge, Connection Step Submission, Step Validation Outcome, Teammate Relationship Record), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-32/SC-32/AT-32, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-32 under the updated criterion (clarification changes allowed).

## UC-33

User story 1 (Show Complete Path After Valid Completion) is from the summary of UC-33, and is consistent with SC-33 main scenario narrative.
Main acceptance scenario is repeated from AT-33-01.
Main flow outcome (solo player requests full path after completion and sees full ordered Start-to-End sequence) is repeated from SC-33 main narrative and AT-33-01 expected results.
Exact-order behavior is repeated from AT-33-02.
Readable full-path presentation behavior is repeated from AT-33-03.
Read-only repeated-view consistency behavior is repeated from AT-33-04.
User story 2 (Handle Invalid or Incomplete Connection Requests) is from the summary of UC-33, and is consistent with SC-33 Alternative Scenario 1a.
Side flow is repeated from UC-33 extension 1a and SC-33 Alternative Scenario 1a.
Side flow is repeated from AT-33-05.
User story 3 (Cancel Path View Request) is from the summary of UC-33, and is consistent with SC-33 Alternative Scenario 2a.
Side flow is repeated from UC-33 extension 2a and SC-33 Alternative Scenario 2a.
Side flow is repeated from AT-33-06.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-33/SC-33/AT-33 flow behavior for view-request handling, stored-path retrieval, exact ordered display with endpoints, readable presentation, repeated-view consistency, read-only behavior, invalid/incomplete unavailable handling, non-misleading output, and cancel behavior.
FR-001a (view any owned completed attempt), FR-005a (step-level teammate context details), FR-013 (1-second 95th-percentile display target), and FR-014 (temporary-unavailable message with manual retry) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Completed Connection Attempt, Full Connection Path, Path View Request, Path View Availability State), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-33/SC-33/AT-33, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-33 under the updated criterion (clarification changes allowed).

## UC-34

User story 1 (View Verified Optimal Path) is from the summary of UC-34, and is consistent with SC-34 main scenario narrative.
Main acceptance scenario is repeated from AT-34-01.
Main flow outcome (solo player requests optimal solution after completion and sees an ordered start-to-end optimal path) is repeated from SC-34 main narrative and AT-34-01 expected results.
Teammate-validity behavior is repeated from AT-34-02.
Minimum-step optimality behavior is repeated from AT-34-03.
Multiple tied-optimal-path handling is repeated from AT-34-04 and aligns with UC-34 open issue treatment.
User story 2 (Handle Unavailable Optimal Solution) is from the summary of UC-34, and is consistent with SC-34 Alternative Scenario 3a.
Side flow is repeated from UC-34 extension 3a and SC-34 Alternative Scenario 3a.
Side flow is repeated from AT-34-05.
User story 3 (Cancel Optimal Solution View) is from the summary of UC-34, and is consistent with SC-34 Alternative Scenario 2a.
Side flow is repeated from UC-34 extension 2a and SC-34 Alternative Scenario 2a.
Side flow is repeated from AT-34-06.
Presentation-clarity behavior is repeated from AT-34-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-013 map directly to UC-34/SC-34/AT-34 flow behavior for post-completion request handling, optimal-path retrieval/verification, ordered display with endpoints, minimum-length correctness, unavailable handling, no partial/misleading output, cancel-before/during-display behavior, and non-mutating completed results.
FR-001a (view any owned completed solo game), FR-001b (deny non-owner access), FR-008a (distinct temporary-unavailable message with manual retry), FR-014 (explicitly identifiable ordered presentation), and FR-015 (1-second 95th-percentile display target under normal operation) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Completed Solo Game, Optimal Solution Path, Optimal Solution Request, Optimal Solution Availability State), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-34/SC-34/AT-34, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-34 under the updated criterion (clarification changes allowed).

## UC-35

Minor wording updates were made so the spec explicitly repeats the UC-35 retrieve-candidate-evidence step and NHL-record-check step in the main success flow before acceptance.

User story 1 (Accept Evidence-Backed Connections) is from the summary of UC-35, and is consistent with SC-35 main scenario narrative.
Main acceptance scenario is repeated from AT-35-01.
Main flow outcome (player submits the next player in the chain, the system retrieves candidate teammate evidence, checks NHL game records, accepts the connection only when qualifying overlap exists, records the evidence reference, and gameplay advances) is now repeated explicitly from UC-35 main flow, SC-35 main narrative, and AT-35-01 expected results.

User story 2 (Reject Unsupported or Unresolved Connections) combines the two non-success validation branches and is consistent with SC-35 alternative scenario narratives.
Side flow is repeated from UC-35 extension 3a and SC-35 Alternative Scenario 3a.
Side flow is repeated from AT-35-02.
Side flow is repeated from UC-35 extension 2a and SC-35 Alternative Scenario 2a.
Side flow is repeated from AT-35-03.
The clarification-derived teammate-overlap rule narrows the UC-35 open issue, but it remains congruent with the use-case intent that acceptance must be grounded in real NHL game participation.

User story 3 (Handle Validation Unavailability Without Corrupting Match Flow) is from the summary of UC-35 extension 2b and is consistent with SC-35 Alternative Scenario 2b.
Side flow is repeated from UC-35 extension 2b and SC-35 Alternative Scenario 2b.
Side flow is repeated from AT-35-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-014 map directly to UC-35/SC-35/AT-35 flow behavior for submission-time evidence validation, candidate evidence retrieval, NHL-record checking, evidence-backed acceptance, evidence-reference recording, unsupported-connection rejection, canonical identity resolution or blocking, temporary-unavailable handling, stable match progression, and consistent validation rule application.
FR-002a comes from the clarification session as the explicit qualifying-teammate rule, and is a valid addition under the updated validation criterion.

Key entities (Connection Submission, Canonical Player Identity, Validation Evidence Reference, Validation Outcome), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-35/SC-35/AT-35, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-35 under the updated criterion (clarification changes allowed).

## UC-36

Minor wording updates were made so the spec explicitly repeats the UC-36 validate/select-evidence/retrieve-metadata sequence in the main success flow before display.

User story 1 (Show Why a Connection Was Accepted) is from the summary of UC-36, and is consistent with SC-36 main success scenario narrative.
Main acceptance scenario is repeated from AT-36-01.
Main flow outcome (player submits a connection step, the system validates the step, selects supporting teammate evidence, retrieves team/season/game-type metadata, displays the accepted connection with that metadata in the turn result, and stores the displayed metadata in match history) is now repeated explicitly from UC-36 main flow, SC-36 main narrative, and AT-36-01 expected results.

User story 2 (Inspect Other Valid Contexts) is from the summary of UC-36 extension 3a, and is consistent with SC-36 Alternative Scenario 3a.
Side flow is repeated from UC-36 extension 3a and SC-36 Alternative Scenario 3a.
Side flow is repeated from AT-36-02.

User story 3 (Receive Honest Feedback When Metadata Is Incomplete) is from the summary of UC-36 extension 3b, and is consistent with SC-36 Alternative Scenario 3b.
Side flow is repeated from UC-36 extension 3b and SC-36 Alternative Scenario 3b.
Side flow is repeated from AT-36-03.

User story 4 (Review the Same Metadata Later) is from the summary of UC-36 extension 4a, and is consistent with SC-36 Alternative Scenario 4a.
Side flow is repeated from UC-36 extension 4a and SC-36 Alternative Scenario 4a.
Side flow is repeated from AT-36-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-014 map directly to UC-36/SC-36/AT-36 flow behavior for metadata retrieval after accepted validation, live turn-result display, match-history storage, multiple-valid-context handling, incomplete-metadata transparency handling, no fabricated metadata, cross-view consistency, and timely presentation.
FR-002a comes from the clarification session as the explicit live-visibility rule for accepted-connection metadata, and is a valid addition under the updated validation criterion.

Key entities (Accepted Connection Metadata Snapshot, Alternate Evidence Context, Metadata Review Flag, Match History Entry), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-36/SC-36/AT-36, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-36 under the updated criterion (clarification changes allowed).

## UC-37

Minor wording updates were made so the spec explicitly repeats the UC-37 receive-data/create-nodes/create-edges/index/query sequence in the main success flow before validation use.

User story 1 (Publish Query-Ready Relationship Data) is from the summary of UC-37, and is consistent with SC-37 main success scenario narrative.
Main acceptance scenario is repeated from AT-37-01.
Main flow outcome (the ingestion pipeline receives normalized NHL player and game data, the system creates or updates player graph nodes, creates or updates teammate edges with evidence metadata, indexes the updated graph data, and the validation service queries that graph data for gameplay validation) is now repeated explicitly from UC-37 main flow, SC-37 main narrative, and AT-37-01 expected results.

User story 2 (Prevent Identity Conflicts from Polluting the Graph) is from the summary of UC-37 extension 2a, and is consistent with SC-37 Alternative Scenario 2a.
Side flow is repeated from UC-37 extension 2a and SC-37 Alternative Scenario 2a.
Side flow is repeated from AT-37-02.

User story 3 (Recover Safely from Partial Write or Indexing Problems) combines the remaining UC-37 extension behavior and is consistent with SC-37 alternative scenario narratives.
Side flow is repeated from UC-37 extension 3a and SC-37 Alternative Scenario 3a.
Side flow is repeated from AT-37-03.
Side flow is repeated from UC-37 extension 4a and SC-37 Alternative Scenario 4a.
Side flow is repeated from AT-37-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-017 map directly to UC-37/SC-37/AT-37 flow behavior for normalized-data ingestion, canonical player-node updates, teammate-edge creation with evidence metadata, indexed query readiness, validation-query use, canonical identity conflict handling, partial-write recovery, indexing-lag degradation, and post-recovery consistency.
FR-003 (regular season/playoff same-game teammate rule), FR-006a (latest-source removal of unsupported active relationships), FR-007a (continue unaffected records while isolating conflicted ones), FR-010 (failed-record diagnostics), and FR-014a (validation uses last fully query-ready graph state during indexing lag) come from the clarification session and are valid additions under the updated validation criterion.

Key entities (Canonical Player Record, Teammate Relationship Record, Relationship Update Batch, Failed Relationship Record, Indexing Lag Incident), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-37/SC-37/AT-37, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-37 under the updated criterion (clarification changes allowed).

## UC-38

Minor wording updates were made so the spec explicitly repeats the UC-38 preconditions that valid source access credentials and an operational ingestion/update pipeline exist when the scheduled refresh begins.

User story 1 (Publish a Fresh Daily Dataset) is from the summary of UC-38, and is consistent with SC-38 main success scenario narrative.
Main acceptance scenario is repeated from AT-38-01.
Main flow outcome (the scheduler triggers the daily refresh job, the system fetches new or changed records since the last successful update, validates and normalizes the data, applies updates to relationship storage, runs data quality and integrity checks, publishes a new dataset version for live validation use, and records completion time and status) is repeated from UC-38 main flow, SC-38 main narrative, and AT-38-01 expected results.
The no-change refresh outcome is a clarification-derived addition that does not conflict with UC-38 and stays within the daily refresh scope.

User story 2 (Keep the Last Safe Dataset During Refresh Failures) is from the summary of UC-38 extension behavior, and is consistent with SC-38 alternative scenario narratives.
Side flow is repeated from UC-38 extension 2a and SC-38 Alternative Scenario 2a.
Side flow is repeated from AT-38-02.
Side flow is repeated from UC-38 extension 5a and SC-38 Alternative Scenario 5a.
Side flow is repeated from AT-38-03.

User story 3 (Preserve Match Consistency During Overlapping Updates) is from the summary of UC-38 extension 4a, and is consistent with SC-38 Alternative Scenario 4a.
Side flow is repeated from UC-38 extension 4a and SC-38 Alternative Scenario 4a.
Side flow is repeated from AT-38-04.
The versioned-read consistency outcome for active matches is repeated by the overlap acceptance scenarios and functional requirements.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-016 map directly to UC-38/SC-38/AT-38 flow behavior for scheduled triggering, fetching changed records, validation and normalization, relationship-data update application, integrity gating, successful publication, completion-status recording, fetch retry and alert handling, failed-publication fallback, partial-update blocking, overlap consistency, active-version visibility, and daily readiness.
FR-002a, FR-006a, FR-014a, and FR-016a come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Daily Refresh Run, Candidate Dataset Version, Published Dataset Version, Last Known Good Dataset, Match Validation Context, Refresh Failure Alert), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-38/SC-38/AT-38, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-38 under the updated criterion (clarification changes allowed).

## UC-39

Minor wording updates were made so the spec explicitly repeats the UC-39 continue-to-next-turn outcome after the accepted explanation is shown.

User story 1 (Show a Clear Validity Explanation) is from the summary of UC-39, and is consistent with SC-39 main scenario narrative.
Main acceptance scenario is repeated from AT-39-01.
Main flow outcome (player submits a connection during their turn, the system validates it against teammate data, retrieves supporting evidence, formats a human-readable explanation including key metadata, displays the explanation in the turn result and match history, and players proceed to the next turn using the clarified result) is now repeated explicitly from UC-39 main flow, SC-39 main narrative, and AT-39-01 expected results.

User story 2 (Show Rejection Feedback Instead of a Validity Explanation) is from the summary of UC-39 extension 2a, and is consistent with SC-39 Alternative Scenario 2a.
Side flow is repeated from UC-39 extension 2a and SC-39 Alternative Scenario 2a.
Side flow is repeated from AT-39-02.

User story 3 (Review Additional Supporting Records) is from the summary of UC-39 extension 3a, and is consistent with SC-39 Alternative Scenario 3a.
Side flow is repeated from UC-39 extension 3a and SC-39 Alternative Scenario 3a.
Side flow is repeated from AT-39-03.
The clarification-derived rule that all active match participants may review additional supporting records narrows visibility behavior but remains congruent with the use-case goal of minimizing disputes through transparent evidence review.

User story 4 (Stay Transparent When Explanation Retrieval Fails) is from the summary of UC-39 extension 3b, and is consistent with SC-39 Alternative Scenario 3b.
Side flow is repeated from UC-39 extension 3b and SC-39 Alternative Scenario 3b.
Side flow is repeated from AT-39-04.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-015 map directly to UC-39/SC-39/AT-39 flow behavior for accepted-connection explanation generation, live turn-result display, history preservation, key-metadata explanation content, invalid-submission rejection feedback, multiple-supporting-record handling, post-validation explanation-failure handling, authoritative single-outcome enforcement, and next-turn progression after explanation display.
FR-004a, FR-004b, and FR-008b come from the clarification session as the explicit shared team/season/game-type explanation content rule, missing-field fallback behavior, and live-match additional-record visibility rule, and are valid additions under the updated validation criterion.

Key entities (Accepted Connection Explanation, Supporting Record, Explanation Context, Explanation Warning, Match History Explanation Entry), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-39/SC-39/AT-39, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-39 under the updated criterion (clarification changes allowed).

## UC-40

User story is from the summary of UC-40, and is consistent with SC-40 main scenario narrative.
Main acceptance scenario is repeated from AT-40-01.
Main flow outcome (authoritative match-state changes are propagated to connected players in real time and reflected without manual refresh) is repeated from SC-40 main narrative and AT-40-01/AT-40-08 expected results.
Main flow ordering behavior is repeated from AT-40-02.
Join/reconnect current-state bootstrap behavior is repeated from AT-40-03.
Side flow is repeated from UC-40 extension 4a and SC-40 Alternative Scenario 4a.
Side flow is repeated from AT-40-04 and AT-40-05.
Side flow is repeated from UC-40 extension 2a and SC-40 Alternative Scenario 2a.
Side flow is repeated from AT-40-06 and recovery behavior is repeated from AT-40-07.
Side flow is repeated from UC-40 extension 1a and SC-40 Alternative Scenario 1a.
Side flow is repeated from AT-40-10 and AT-40-11.
Side flow is repeated from UC-40 extension 3a and SC-40 Alternative Scenario 3a.
Side flow is repeated from AT-40-12 and AT-40-13.
UC-40 extension 4b timeout-removal flow is intentionally replaced in spec.md by clarification-derived timer-loss handling (no separate disconnection-timeout policy), which is permitted by the updated validation rule.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-011 map to UC-40/SC-40/AT-40 flow behavior for propagation, ordering, resynchronization, outage handling, rapid updates, and conflict resolution.
FR-012 through FR-013 come from the clarification session and validly supersede UC-40 extension 4b/AT-40-14/AT-40-15 timeout-removal assumptions with timer-based loss and bounded rejoin behavior.

Key entities, assumptions, and dependencies are plausible and consistent with the scenario/test artifacts, with clarification-based disconnect policy explicitly documented.

The success criteria are not direct restatements from UC-40/SC-40/AT-40, but they are reasonable measurable outcomes and do not conflict with the use case under the clarification rule.

Validation result: pass for UC-40 under the updated criterion (clarification changes allowed).

## UC-41

User story is from the summary of UC-41, and is consistent with SC-41 main scenario narrative.
Main acceptance scenario is repeated from AT-41-01.
Main flow outcome (many concurrent requests are processed, resources are allocated, matches are created in parallel, and players are assigned quickly) is repeated from SC-41 main narrative and AT-41-01/AT-41-03 expected results.
Scalability behavior under increasing staged demand is repeated from AT-41-02.
Match-isolation behavior is repeated from AT-41-08.
Side flow is repeated from UC-41 extension 3a and SC-41 Alternative Scenario 3a.
Side flow is repeated from AT-41-04.
Capacity-recovery queue processing behavior is repeated from AT-41-05.
Side flow is repeated from UC-41 extension 2a and SC-41 Alternative Scenario 2a.
Side flow is repeated from AT-41-06.
Recovery flow is repeated from AT-41-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-013 map to UC-41/SC-41/AT-41 flow behavior for concurrent intake, parallel match creation, capacity handling, outage messaging/recovery, stability, and match isolation.
FR-001a (idempotent one-active request per player/session), FR-005a (utilization-threshold entry to capacity mode), FR-007a (FIFO queue processing), FR-008a (5-minute queue expiry with explicit feedback), and FR-010a (explicit retry required after recovery) come from the clarification session and are valid additions per the updated validation criterion.

Key entities, assumptions, and dependencies are plausible and consistent with the scenario/test artifacts, including explicit queueing lifecycle and availability-state handling.

The success criteria are not direct restatements from UC-41/SC-41/AT-41, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-41 under the updated criterion (clarification changes allowed).

## UC-42

User story 1 (Broadcast Turn and Timer Updates) is from the summary of UC-42, and is consistent with SC-42 main scenario narrative.
Main acceptance scenario is repeated from AT-42-01.
Main flow outcome (turns and timers remain synchronized across all connected clients in real time) is repeated from SC-42 main narrative and AT-42-01 expected results.
Turn-broadcast behavior is repeated from AT-42-02 and AT-42-08.
Timer-broadcast behavior is repeated from AT-42-03.
Consistent multi-turn synchronization is repeated from AT-42-04.
Side flow is repeated from UC-42 extension 2a and SC-42 Alternative Scenario 2a.
Side flow is repeated from AT-42-05 and AT-42-06.
Side flow is repeated from UC-42 extension 3a and SC-42 Alternative Scenario 3a.
Side flow is repeated from AT-42-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-42/SC-42/AT-42 flow behavior for connection establishment, turn/timer propagation, client update, state consistency, reconnection, and resynchronization.
FR-006a (exponential backoff retry for 30 seconds), FR-008a (turn outcome determined by timer during disconnect), and FR-009a (sequence/version-based message ordering and stale-update ignoring) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Match Synchronization State, Connection Session, Synchronization Update Event, Resynchronization Snapshot), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-42/SC-42/AT-42, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-42 under the updated criterion (clarification changes allowed).

## UC-43

User story 1 (Apply Valid Actions Through Server Authority) is from the summary of UC-43, and is consistent with SC-43 main scenario narrative.
Main acceptance scenario is repeated from AT-43-01.
Main flow outcome (server validates, applies, and broadcasts updated authoritative state to all clients) is repeated from SC-43 main narrative and AT-43-01 expected results.
Client state consistency behavior is repeated from AT-43-06.
Side flow is repeated from UC-43 extension 3a and SC-43 Alternative Scenario 3a.
Side flow is repeated from AT-43-03, AT-43-04, and AT-43-05.
No-partial-update behavior is repeated from AT-43-08.
User story 2 (Reject Invalid and Suspicious Actions) reinforces the security/anti-cheat aspect of the main flows under the stated rule (clarification-derived changes are valid).
Side flow is repeated from UC-43 extension 2a and SC-43 Alternative Scenario 2a.
Side flow is repeated from AT-43-07.
User story 3 (Preserve Authority Across Disconnect and Resync) maps to disconnect/reconnect resilience behavior.
Reconnect resynchronization behavior is repeated from AT-43-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-43/SC-43/AT-43 flow behavior for server authority, action validation, state application, broadcast, rejection, and disconnect/resync handling.
FR-007a (idempotent action-fingerprint duplicate rejection) and FR-007b (100ms replay window) come from the clarification session and are valid additions per the updated validation criterion.
FR-013 (suspicious action audit records) and FR-013a (5 suspicious submissions within 10 minutes triggers high-severity event) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Authoritative Match State, Client Action Submission, Action Validation Outcome, Resynchronization Snapshot, Suspicious Action Audit Record) and dependencies (active match-session management, server-side validation rules, client update channel, existing session validation) all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-43/SC-43/AT-43, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-43 under the updated criterion (clarification changes allowed).

## UC-44

User story 1 (Show Immediate Invalid Submission Feedback) is from the summary of UC-44, and is consistent with SC-44 main scenario narrative.
Main acceptance scenario is repeated from AT-44-01.
Main flow outcome (invalid submission is rejected with clear reason and player can correct and continue) is repeated from SC-44 main narrative and AT-44-01/AT-44-04 expected results.
Immediate-feedback behavior is repeated from AT-44-02.
State-integrity-on-rejection behavior is repeated from AT-44-03.
Side flow is repeated from UC-44 extension 3a and SC-44 Alternative Scenario 3a.
Side flow is repeated from AT-44-08.
Side flow is repeated from UC-44 extension 3b and SC-44 Alternative Scenario 3b.
Side flow is repeated from AT-44-09.
Side flow is repeated from UC-44 extension 3c and SC-44 Alternative Scenario 3c.
Side flow is repeated from AT-44-10.
Side flow is repeated from UC-44 extension 3d and SC-44 Alternative Scenario 3d.
Side flow is repeated from AT-44-01.
Side flow is repeated from UC-44 extension 2a and SC-44 Alternative Scenario 2a.
Side flow is repeated from AT-44-05.
Side flow is repeated from UC-44 extension 1a and SC-44 Alternative Scenario 1a.
Side flow is repeated from AT-44-06.
Message-clarity behavior is repeated from AT-44-07.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-012 map directly to UC-44/SC-44/AT-44 flow behavior for validation, immediate rejection feedback, reason-specific messaging, unavailability handling, state integrity, correction flow, cancellation handling, and understandable wording.
FR-013 (separate messages when multiple invalid reasons apply), FR-014 (turn timer continues during error handling), FR-015 (auto-retry up to 30 seconds before manual retry), and FR-016 (auto-dismiss messages after 3 seconds) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Player Submission Attempt, Validation Outcome, Match State Snapshot, Blocking Effect Context), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-44/SC-44/AT-44, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-44 under the updated criterion (clarification changes allowed).

## UC-45

User story 1 (Reject Duplicate Submissions) is from the summary of UC-45, and is consistent with SC-45 main scenario narrative.
Main acceptance scenario is repeated from AT-45-01.
Main flow outcome (duplicate submission is rejected, clear duplicate-not-allowed feedback is shown, and player can continue by submitting a different player) is repeated from SC-45 main narrative and AT-45-01/AT-45-04 expected results.
Non-duplicate acceptance behavior is repeated from AT-45-02.
State-integrity-on-duplicate-rejection behavior is repeated from AT-45-03.
Cross-move duplicate prevention behavior is repeated from AT-45-07.
Side flow is repeated from UC-45 extension 2a and SC-45 Alternative Scenario 2a.
Side flow is repeated from AT-45-05.
Side flow is repeated from UC-45 extension 1a and SC-45 Alternative Scenario 1a.
Side flow is repeated from AT-45-06.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-45/SC-45/AT-45 flow behavior for duplicate evaluation/rejection, clear feedback, unchanged game state on reject/cancel, normal non-duplicate acceptance, used-player record updates, temporary-unavailable handling, and session-scope continuity.
FR-011 through FR-014 (canonical identity rule, match-wide multiplayer pool, near-simultaneous reservation/duplicate outcome, and fail-closed unavailable-check handling with manual retry guidance) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Game Session Used-Player Record, Submission Attempt, Duplicate Validation Outcome, Game Progress Snapshot), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-45/SC-45/AT-45, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-45 under the updated criterion (clarification changes allowed).

## UC-46

User story 1 (Continue Match on Disconnect) is from the summary of UC-46, and is consistent with SC-46 main scenario narrative.
Main acceptance scenario is repeated from AT-46-01.
Main flow outcome (server detects disconnection, match remains stable, timer continues, reconnect before expiry restores player and state) is repeated from SC-46 main narrative and AT-46-01/AT-46-02/AT-46-03 expected results.
Reconnect resynchronization behavior is repeated from AT-46-04.
Side flow is repeated from UC-46 extension 4a and SC-46 Alternative Scenario 4a.
Side flow is repeated from AT-46-05.
Side flow is repeated from UC-46 extension 4b and SC-46 Alternative Scenario 4b.
Side flow is repeated from AT-46-06.
User story 2 (Rejoin and Resynchronize Match) is consistent with UC-46 main flow step 4/5 and reinforced by AT-46-03/AT-46-04.
User story 3 (Resolve Non-Reconnect by Timeout) is consistent with UC-46 extension 4a/4b and reinforced by AT-46-05/AT-46-06.

Functional requirements are congruent with the use case under the stated rule (clarification-derived changes are valid).
FR-001 through FR-010 map directly to UC-46/SC-46/AT-46 flow behavior for disconnect detection/fallback, continued timer-driven play, reconnect restoration, timeout loss resolution, and match-state consistency.
FR-011 (disconnected player's turn can expire and be lost), FR-012 (both-disconnected outcome based on first turn-timer expiry), FR-013 (opponent disconnected/reconnected status messages), and FR-014 (identity-mismatch reconnect rejection) come from the clarification session and are valid additions per the updated validation criterion.

Key entities (Match Session, Player Participation State, Reconnect Eligibility Window, Match Outcome Record), assumptions, and dependencies all look plausible with respect to this use case and remain consistent with the scenario/test artifacts.

The success criteria are not direct restatements from UC-46/SC-46/AT-46, but they are reasonable measurable outcomes and do not conflict with the use case.

Validation result: pass for UC-46 under the updated criterion (clarification changes allowed).
