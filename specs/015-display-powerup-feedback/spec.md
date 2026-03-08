# Feature Specification: Display Clear Feedback for Powerup Usage

**Feature Branch**: `015-display-powerup-feedback`  
**Created**: 2026-03-06  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-15, Display Clear Feedback for Powerup Usage, for the NHL connections-oriented multiplayer game."

## Definitions

- **Powerup feedback**: The player-visible explanation of which powerup was used and how the authoritative match state changed.
- **Explicit feedback message**: The player-visible banner, notice, or inline message that names the powerup, states the resulting effect, and is shown only to the initiating player and directly affected participants.
- **State-only update**: The authoritative shared-state change delivered to a participant whose match view must reflect the outcome but who is not entitled to the explicit feedback message.
- **Affected UI elements**: The parts of the live match view that reflect the powerup outcome, limited to timers, turn indicators, chain state, available actions, and reviewable history surfaces changed by that outcome.
- **Partial effect**: A successful activation where only part of the intended outcome could be applied because of current match constraints.
- **Fallback feedback**: A simpler player-visible notice shown when the normal explicit feedback message cannot be rendered from the received payload and the system must refresh authoritative state.
- **Usable authoritative match view**: A corrected live match view that shows the current authoritative values for every feedback-affected timer, turn, chain, available-action, and history element relevant to the outcome, with no stale pre-refresh message left presented as current.

## Clarifications

### Session 2026-03-06

- Q: After a temporary disconnect, should the player see the original missed powerup feedback or a reconnect-time summary? → A: Show a reconnect-time authoritative summary of the final powerup outcome instead of replaying the original message.
- Q: Which participants should see the explicit powerup feedback message? → A: Show the explicit feedback message to the initiating player and any directly affected participants.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand a Successful Powerup Outcome Immediately (Priority: P1)

As a player who just used a powerup in an active multiplayer match, I want immediate, clear feedback about what changed so I can continue play without guessing.

**Why this priority**: This is the core value of UC-15. If the player cannot quickly understand the effect of a successful powerup, live play becomes confusing and unfair.

**Independent Test**: Can be fully tested by activating a valid powerup in an active match and verifying that the initiating player and any directly affected participant see feedback naming the powerup and describing the effect, unaffected authorized participants receive only the required state update, the updated match view matches the outcome, and the event is preserved in match history.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where a player activates a valid powerup and the authoritative match state accepts the effect, **When** the system records that successful outcome and emits the structured powerup feedback event for it, **Then** the initiating player sees feedback that names the powerup and explains the resulting match change in plain language.
2. **Given** a successful powerup use changes timers, turn status, chain state, or available actions, **When** the player sees the feedback, **Then** the affected match view updates to match the same outcome described in the message.
3. **Given** a successful powerup use is completed, **When** the player later reviews in-match history during the same match, **Then** the event appears as a reviewable record of the powerup usage and outcome.
4. **Given** a successful powerup use affects another participant's live match state, **When** the outcome is delivered, **Then** that directly affected participant also sees the explicit feedback message for the same authoritative outcome.
5. **Given** another authorized participant's match view must reflect the resulting shared state but that participant was not directly affected by the powerup outcome, **When** the update is delivered, **Then** that participant receives the needed state-only update without the explicit feedback message.

---

### User Story 2 - Recover Missed Feedback After a Temporary Disconnect (Priority: P2)

As a player who temporarily loses connection during a live match, I want missed powerup feedback to be restored when I return so I do not continue from stale or incomplete information.

**Why this priority**: Real-time multiplayer integrity depends on reconnecting players returning to one clear authoritative outcome even if they missed the original live event.

**Independent Test**: Can be tested by disconnecting the initiating player before the feedback arrives, applying a successful powerup effect, reconnecting the player, and confirming that the player receives a reconnect-time authoritative summary of the missed outcome and resumes with the current state.

**Acceptance Scenarios**:

1. **Given** a player misses a successful powerup feedback event because of a temporary connection issue, **When** that player reconnects during the active match and the system resynchronizes the missed powerup outcome, **Then** the system shows a reconnect-time authoritative summary of the final powerup outcome together with the current authoritative match state.
2. **Given** connected participants continued play while one player was disconnected, **When** the disconnected player returns, **Then** the system shows one authoritative outcome for the missed powerup use and does not present conflicting older state.

---

### User Story 3 - Stay Informed When Feedback Details Are Imperfect (Priority: P3)

As a player receiving powerup feedback, I want unusual outcomes and data problems to be explained clearly so I can still understand the match state even when the normal message cannot be shown exactly as planned.

**Why this priority**: Partial effects and malformed feedback data are lower-frequency cases, but they are high-risk sources of confusion if the system does not explain them explicitly.

**Independent Test**: Can be tested by triggering a partially applied powerup effect and by injecting a malformed feedback payload, then verifying that the player receives explicit partial-effect wording or fallback feedback plus authoritative correction.

**Acceptance Scenarios**:

1. **Given** a powerup is accepted but only partially applied because of current match constraints, **When** feedback is shown, **Then** the system explicitly identifies the portion that applied and the portion that did not.
2. **Given** the client receives a malformed or incomplete feedback payload for a powerup event, **When** the normal message cannot be rendered, **Then** the system shows fallback feedback, refreshes authoritative state, and restores a clear view of the outcome without silent failure.

### Edge Cases

- A player receives two powerup outcomes in close succession and each message must remain distinguishable from the other in match history and live feedback.
- A reconnecting player misses both the feedback message and the related UI change, so recovery must restore the full authoritative outcome rather than only a generic notice.
- A partial effect changes one visible part of the match while leaving another unchanged, and the feedback must explain that difference explicitly.
- A malformed payload occurs after the powerup effect has already changed the match state, so fallback handling must correct the player view without implying that the event never happened.
- The successful use exhausts the player's last remaining copy of a powerup, and the feedback must still make the immediate state change understandable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST generate player-visible feedback for every successful powerup activation that changes authoritative match state.
- **FR-001a**: For every successful powerup activation that changes authoritative match state, the system MUST preserve one authoritative feedback outcome record so live feedback, reconnect recovery, and history all refer to the same accepted result.
- **FR-002**: Successful powerup feedback MUST identify the powerup used and describe the resulting match change in plain language that a player can understand during live play.
- **FR-002a**: The system MUST deliver the explicit powerup feedback message to the initiating player and to any directly affected participant whose live match state changed because of that powerup outcome.
- **FR-003**: The system MUST update every affected match-view element so the visible state is consistent with the powerup feedback shown to the player.
- **FR-004**: The system MUST preserve each successful powerup feedback outcome in reviewable in-match history for the duration of the active match.
- **FR-004a**: The reviewable history entry and any reconnect-time summary for a successful powerup outcome MUST describe the same final authoritative meaning as the live explicit feedback message, without conflicting wording about what changed.
- **FR-005**: The initiating player MUST receive successful powerup feedback without needing to manually refresh or leave the active match flow.
- **FR-006**: If the initiating player misses a successful powerup feedback event because of a temporary connection issue, the system MUST show a reconnect-time authoritative summary of the final powerup outcome when the player reconnects during the same match.
- **FR-007**: Reconnect recovery MUST reconcile the player to one current authoritative outcome for the missed powerup use and MUST NOT present stale or conflicting earlier state as current.
- **FR-008**: If a powerup is accepted but only partially applied because of current match constraints, the system MUST explicitly state which effect was applied and which intended effect did not occur.
- **FR-009**: Partial-effect feedback MUST NOT use wording or visual treatment that implies the full intended effect occurred.
- **FR-010**: If the client receives a malformed or incomplete powerup feedback payload that cannot be rendered normally, the system MUST show fallback feedback indicating that a powerup event occurred.
- **FR-011**: After showing fallback feedback for malformed or incomplete payload data, the system MUST refresh or otherwise restore the authoritative match state so the player can understand the actual outcome.
- **FR-012**: Malformed-payload handling MUST fail safely by avoiding silent loss of feedback and by preserving a usable match view for the player.
- **FR-012a**: If fallback recovery occurs after the underlying match state has already changed, the system MUST replace any stale or unusable pre-refresh feedback with the corrected authoritative current-state details for that outcome.
- **FR-013**: Powerup feedback and reviewable history MUST be visible only to active match participants and, for reviewable history only, `admin` reviewers using approved review paths for that match context.
- **FR-013a**: Participants whose match state is not directly affected by a successful powerup use MUST still receive any needed state updates, but they MUST NOT be shown the explicit feedback message unless they are the initiating player or a directly affected participant.
- **FR-013b**: `Admin` review viewers who are not active match participants MAY access reviewable powerup history through approved review paths, but they MUST NOT receive player-scoped live explicit feedback messages.
- **FR-014**: The system MUST keep the ordering of powerup feedback consistent with the authoritative order of match events so players can correctly interpret what changed first.
- **FR-014a**: If multiple successful powerup outcomes occur close together, the system MUST keep them individually distinguishable as separate live and history outcomes while preserving authoritative order.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: This feature MUST keep authoritative powerup-outcome creation within backend match/gameplay services and keep rendering of feedback, affected live-match views, and history presentation within frontend gameplay surfaces, with any changed UI components documented for their affected paths.
- **CR-002 (Data Boundaries)**: This feature MUST treat powerup feedback, reconnect recovery details, and in-match history entries as session-domain match data; SQLite ownership for identity/profile data remains unchanged, and Neo4j ownership for NHL relationship validation remains unchanged.
- **CR-003 (Security)**: Access to live powerup feedback and in-match history MUST require an authenticated or guest-authorized participant relationship to the active match under the existing `registered_user` and `guest_user` roles; explicit live feedback messages are limited to the initiating player and directly affected participants, while `admin` access MAY use separately authorized review paths but MUST NOT bypass player-facing match authorization.
- **CR-004 (Real-Time Integrity)**: All feedback wording, affected UI changes, reconnect recovery, and fallback correction MUST derive from one server-authoritative powerup outcome so participants converge on the same match state after successful use or recovery.
- **CR-005 (Testing and CI)**: Automated coverage MUST include integration testing for successful feedback display, reconnect recovery, partial-effect messaging, and malformed-payload fallback, plus contract coverage if player-visible match-event or history interfaces change; all required CI checks MUST pass before merge.
- **CR-006 (Traceability)**: This specification MUST trace its user stories and requirements to [UC-15](../../UCs/UC-15.md), [SC-15](../../SCs/SC-15.md), and [AT-15](../../ATs/AT-15.md).
- **CR-007 (Documentation)**: Player-facing and team documentation MUST describe what players will see after successful powerup use, how partial outcomes are explained, how reconnect recovery restores missed feedback, how malformed-event fallback works, and which changed gameplay UI components need purpose comments, concise function-level docs, and Storybook updates where applicable.

### Assumptions

- This feature applies only to active multiplayer matches and only after a powerup activation has already been validated and accepted by the authoritative match flow.
- Powerup activation rules, inventory consumption, and rejection reasons are defined in earlier powerup-related use cases and are only referenced here when they affect feedback clarity.
- The match already has a reviewable activity history or equivalent event surface available during live play.
- A reconnecting player receives a reconnect-time authoritative summary of the final powerup outcome rather than a replay of the original live message.
- The explicit live feedback message is shown only to the initiating player and any directly affected participant; other participants rely on updated shared match state rather than duplicate message delivery.
- Fallback recovery for malformed feedback data may replace the unusable message with authoritative current-state details rather than reproducing the original raw event payload.

### Dependencies

- Successful powerup activation behavior MUST provide an authoritative outcome that this feature can describe to players.
- Live match synchronization behavior MUST support reconnect recovery for players who miss powerup feedback in real time.
- The gameplay interface MUST expose the affected match-view elements that need to reflect the powerup outcome.
- The match's reviewable history surface MUST support recording successful powerup usage outcomes for in-match review.

### Outcome Ownership

- **Initiating-player feedback outcome**: Owned by the authoritative match outcome and the player-facing gameplay view so the player sees one clear explanation of the powerup result.
- **Directly affected participant feedback outcome**: Owned by the authoritative match outcome and the impacted participant view so any participant whose live match state changed receives the same explicit explanation.
- **Shared match-view outcome**: Owned by the authoritative match state and the participant views that must reflect changed timers, turn status, chain state, or available actions, even when those participants do not receive the explicit feedback message.
- **History outcome**: Owned by the reviewable in-match event history that records successful powerup usage outcomes.
- **Recovery outcome**: Owned by reconnect and fallback correction behavior that restores clarity when live delivery fails or feedback data is malformed.

### Key Entities *(include if feature involves data)*

- **Powerup Feedback Outcome**: The player-visible statement of which powerup was used and how the authoritative match state changed.
- **Affected Match View**: The live state shown to participants after a powerup outcome, including any timers, turn indicators, chain details, available actions, or history entries impacted by the effect.
- **Partial Effect Detail**: The explicit breakdown of which portion of an intended powerup outcome happened and which portion did not.
- **Fallback Correction**: The simplified notice and authoritative refresh result used when a normal powerup feedback payload cannot be rendered safely.
- **History Entry**: The reviewable in-match record of a successful powerup usage outcome.

### Terminology

- **Initiating player**: The participant who activated the powerup that produced the feedback.
- **Directly affected participant**: A participant other than the initiating player whose live match state changed because of the powerup outcome and who therefore receives the explicit feedback message.
- **Authoritative outcome**: The single accepted match result for the powerup use that all participant views must reflect.
- **Reconnect-time authoritative summary**: The reconnect explanation of the final powerup outcome, shown instead of replaying the original live message, so the player returns to the current authoritative state without stale or duplicate event presentation.
- **Review viewer**: An `admin` acting through an approved review path who may read reviewable match history but is not part of player-scoped live feedback delivery.

### Traceability Matrix

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|--------|--------|--------|
| FR-001 | User Story 1 Scenario 1 | AT-15-01 |
| FR-001a | User Story 1 Scenario 1 | AT-15-01 |
| FR-002 | User Story 1 Scenario 1 | AT-15-01 |
| FR-002a | User Story 1 Scenario 4 | AT-15-01 plus participant-visibility integration coverage defined during planning |
| FR-003 | User Story 1 Scenario 2 | AT-15-01 |
| FR-004 | User Story 1 Scenario 3 | AT-15-01 |
| FR-004a | User Story 1 Scenario 3; User Story 2 Scenario 1 | AT-15-01, AT-15-02 |
| FR-005 | User Story 1 Scenario 1 | AT-15-01 |
| FR-006 | User Story 2 Scenario 1 | AT-15-02 |
| FR-007 | User Story 2 Scenario 2 | AT-15-02 |
| FR-008 | User Story 3 Scenario 1 | AT-15-03 |
| FR-009 | User Story 3 Scenario 1 | AT-15-03 |
| FR-010 | User Story 3 Scenario 2 | AT-15-04 |
| FR-011 | User Story 3 Scenario 2 | AT-15-04 |
| FR-012 | User Story 3 Scenario 2 | AT-15-04 |
| FR-012a | User Story 3 Scenario 2 | AT-15-04 |
| FR-013 | User Story 1 Scenario 3; User Story 2 Scenario 1 | AT-15-01, AT-15-02 plus access-control coverage defined during planning |
| FR-013a | User Story 1 Scenario 5 | Participant-visibility integration coverage defined during planning |
| FR-013b | User Story 1 Scenario 3 | History-access integration coverage defined during planning |
| FR-014 | User Story 1 Scenario 2; User Story 2 Scenario 2 | AT-15-01, AT-15-02 plus event-order integration coverage defined during planning |
| FR-014a | User Story 1 Scenario 2 | Event-distinguishability integration coverage defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 30 successful powerup uses, 100% show player-visible feedback that identifies the powerup and explains the outcome, and at least 95% reach the initiating player's live match view within 2 seconds of the authoritative result, with 100% visible within 5 seconds.
- **SC-002**: In the same successful-use testing, 100% of affected timers, turn indicators, chain details, available-action controls, or other impacted live-match elements match the outcome described in the feedback, and 100% of successful uses create a reviewable history entry during the active match.
- **SC-002a**: In the same successful-use testing, 100% of reconnect summaries and reviewable history entries use wording that preserves the same final authoritative meaning as the live explicit feedback for the same outcome.
- **SC-003**: In acceptance testing of at least 15 reconnect scenarios where the initiating player misses the live powerup feedback, 100% of players return to one correct authoritative outcome within 5 seconds of reconnect, and 0% are shown conflicting older state as current.
- **SC-004**: In acceptance testing of at least 15 partial-effect outcomes, 100% of feedback messages explicitly distinguish the applied portion from the unapplied portion, and 0% describe a partial effect as though it were a full effect.
- **SC-005**: In acceptance testing of at least 15 malformed or incomplete feedback payload scenarios, 100% show fallback feedback, 100% restore a usable authoritative match view containing the current authoritative values for every affected timer, turn, chain, available-action, and history element relevant to the outcome, and 0% leave a stale pre-refresh message presented as current.
- **SC-006**: In moderated review of at least 20 players using live-match powerups, at least 90% can correctly explain what changed after seeing successful, partial-effect, and recovered fallback feedback without facilitator help.
