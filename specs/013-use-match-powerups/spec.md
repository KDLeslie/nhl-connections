# Feature Specification: Use Powerups During a Match

**Feature Branch**: `013-use-match-powerups`  
**Created**: 2026-03-06  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-13, Use Powerups During a Match, for the NHL connections-oriented multiplayer game."

## Clarifications

### Session 2026-03-06

- Q: Which rule should resolve nearly simultaneous conflicting powerup activation requests? → A: First valid activation request received by the authoritative server wins; later conflicting requests are rejected against the updated state.
- Q: What default timing window should apply to in-match powerups when a specific powerup does not define its own window? → A: The default window is the player's own active turn before that turn's timer expires, unless a specific powerup explicitly defines a different window.
- Q: What should reconnecting clients receive after missing a successful powerup update? → A: Only the latest authoritative match state needed to resume play.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Activate an Eligible Powerup (Priority: P1)

As a player in an active multiplayer match, I want to activate one of my currently usable powerups so I can improve my chances of staying alive in the round.

**Why this priority**: Successful in-match activation is the core value of UC-13 and the reason the feature exists.

**Independent Test**: Can be fully tested by starting an active match, giving a player a valid powerup with a valid timing window and target context, activating it, and verifying the effect changes match state for affected participants.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where a player has at least one currently usable powerup, **When** the player selects an eligible powerup from that player's current in-match powerup set and activates it during an allowed timing window, **Then** the system validates the request, applies the effect to authoritative match state, and continues gameplay with the updated state.
2. **Given** a valid powerup activation changes match state for more than one participant, **When** the effect is applied, **Then** each affected connected participant receives the updated match state without needing to refresh or rejoin.
3. **Given** a powerup does not define a custom activation window, **When** a player attempts to use it outside that player's own active turn or after that turn timer expires, **Then** the system rejects the request as outside the allowed timing window.
4. **Given** a participant is choosing among current in-match powerups, **When** the system presents those powerups for live selection, **Then** it indicates which ones require target selection before submission.

---

### User Story 2 - Receive Clear Rejection for Invalid Activation Attempts (Priority: P2)

As a player trying to use a powerup, I want to know immediately why an activation is rejected so I can make a valid next move without guessing.

**Why this priority**: Invalid activations are frequent edge conditions in live play and must be handled clearly to protect fairness and usability.

**Independent Test**: Can be tested by attempting activations with no remaining uses, outside an allowed timing window, and with an invalid target, then verifying that each case is blocked with specific feedback and without changing match state.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where the selected powerup has no remaining uses for the player, **When** the player attempts to activate it, **Then** the system rejects the request, explains that no uses remain, and leaves match state unchanged.
2. **Given** an active multiplayer match where the selected powerup exists but the current timing window does not permit its use, **When** the player attempts activation, **Then** the system rejects the request, explains the timing restriction, and leaves match state unchanged.
3. **Given** an active multiplayer match where the selected powerup requires a valid target, **When** the player submits an invalid target, **Then** the system rejects the request, identifies the targeting issue, and prompts the player to choose a valid target if one exists.
4. **Given** an active multiplayer match where powerup use is currently not permitted because the match state has advanced, paused, or ended, **When** the player attempts activation, **Then** the system rejects the request, explains that the action is unavailable in the current state, and leaves match state unchanged.

---

### User Story 3 - Stay Synchronized Through Temporary Disconnects (Priority: P3)

As a player affected by a temporary disconnect during powerup play, I want to return to the current authoritative state so I do not continue from stale information.

**Why this priority**: Real-time multiplayer integrity requires reconnection behavior that preserves one authoritative outcome even when some clients miss the original update.

**Independent Test**: Can be tested by disconnecting one affected client during a successful powerup activation, reconnecting that client, and verifying that the client sees the same current state as connected participants.

**Acceptance Scenarios**:

1. **Given** a powerup is successfully applied while an affected client is temporarily disconnected, **When** that client reconnects before the match ends, **Then** the system uses retained synchronization state to deliver only the latest authoritative match state needed to resume play, including the applied powerup effect.
2. **Given** other participants remain connected while one affected client is temporarily disconnected, **When** a valid powerup is activated, **Then** connected participants continue play without rollback and the disconnected participant does not receive a conflicting older state on return.
3. **Given** two conflicting powerup activation requests arrive nearly simultaneously, **When** the authoritative server evaluates them, **Then** the first valid request received is applied and later conflicting requests are rejected against the updated match state.

### Edge Cases

- A player attempts to activate a powerup after the match has ended or while powerup activation is otherwise not permitted.
- Two or more conflicting powerup activation requests arrive close together; the first valid request received by the authoritative server wins and later conflicting requests are rejected against the updated state.
- A powerup with no custom timing override must be rejected if the player attempts to use it outside that player's own active turn or after turn-timer expiry.
- A powerup that does not require a target must not prompt for one or fail because no target was supplied.
- The match context changes between the player opening the powerup options and submitting the request, causing an apparently valid timing window or target to become invalid at validation time.
- A reconnecting client must resume from the latest authoritative post-activation snapshot only, not from stale pre-activation state or replayed missed events.
- A successful activation must advance the authoritative state exactly once so connected and reconnecting participants converge on one newer state version.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow only an active participant in an active multiplayer match to request in-match powerup activation.
- **FR-002**: The system MUST present each player only with powerups that are part of that player's current in-match powerup set for the match and MUST allow in-match selection only from that set.
- **FR-002a**: The system MUST identify, before submission, whether each visible in-match powerup requires a target.
- **FR-003**: The system MUST validate that the selected powerup is still available to the requesting player at the moment the activation request is processed.
- **FR-004**: The system MUST validate all powerup-specific timing rules against the current authoritative match state before applying an effect.
- **FR-004a**: If a powerup does not define a custom timing rule, the system MUST treat the player's own active turn before turn-timer expiry as the default allowed activation window.
- **FR-005**: The system MUST validate all required targeting rules against the current authoritative match state before applying an effect.
- **FR-005a**: If a powerup's effect or target rules depend on NHL player or teammate relationship data, the system MUST validate that part of the request against the canonical NHL graph; powerups whose effects do not depend on NHL relationship data MUST be validated against current authoritative match state only.
- **FR-006**: The system MUST apply the powerup effect to authoritative match state only after availability, timing, and targeting validation succeed.
- **FR-006a**: Every successful powerup activation in this feature MUST advance the authoritative match state exactly once and produce exactly one newer authoritative state version.
- **FR-007**: The system MUST distribute the resulting authoritative match state to all affected connected participants after a successful activation.
- **FR-008**: The system MUST reject an activation request when the selected powerup has no remaining uses and MUST inform the requesting player that no uses remain.
- **FR-009**: The system MUST reject an activation request that falls outside the allowed timing window and MUST inform the requesting player of the timing constraint.
- **FR-010**: The system MUST reject an activation request with an invalid target and MUST identify that the target is invalid to the requesting player.
- **FR-011**: The system MUST leave authoritative match state unchanged when an activation request is rejected for availability, timing, or targeting reasons.
- **FR-012**: The system MUST allow a player whose targeted activation is rejected for invalid targeting to submit a corrected target while the match still permits that powerup to be used.
- **FR-013**: The system MUST preserve successful powerup outcomes in authoritative match state and retain the synchronization state needed to resynchronize affected clients even if one or more of them are temporarily disconnected during update delivery.
- **FR-014**: The system MUST provide a reconnecting affected client with the latest authoritative match state after a successful powerup activation so that the client is resynchronized with ongoing play.
- **FR-014a**: Reconnect resynchronization for this feature MUST rely on the latest authoritative match snapshot needed to resume play and MUST NOT require replay of missed powerup events.
- **FR-015**: The system MUST prevent outdated client state from overwriting a newer authoritative powerup outcome during reconnect or update recovery.
- **FR-016**: The system MUST reject powerup activation attempts made when the match is no longer in a state that permits powerup use and MUST communicate that the action is unavailable.
- **FR-017**: When conflicting powerup activation requests are received nearly simultaneously, the system MUST apply the first valid request received by the authoritative server and MUST reject later conflicting requests against the updated authoritative match state.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: This feature MUST preserve the separation between gameplay UI responsibilities, backend match orchestration, and graph-validation responsibilities, with changes limited to in-match powerup interaction surfaces and authoritative multiplayer match services.
- **CR-002 (Data Boundaries)**: The feature MUST keep account/profile and saved loadout ownership in SQLite-backed account scope, keep NHL teammate/relationship validation in Neo4j-backed gameplay graph scope, and treat in-match powerup activation, validation outcomes, and reconnect synchronization as session-domain runtime state.
- **CR-003 (Security)**: Powerup activation and resulting match-state visibility MUST be limited to authorized match participants with role handling defined for `registered_user` and `guest_user`; `admin` access MAY use broader operational review capabilities only where separately authorized by platform policy, but MUST NOT use participant-scoped activation, listing, or resynchronization paths and MUST NOT bypass participant authorization rules for gameplay actions.
- **CR-004 (Real-Time Integrity)**: Powerup effects, timing validation, targeting validation, and reconnect outcomes MUST remain server-authoritative so all participants converge on one deterministic match state after each activation attempt.
- **CR-005 (Testing and CI)**: Automated coverage MUST include integration tests for successful activation, exhausted inventory rejection, timing-window rejection, invalid-target rejection, and reconnect resynchronization; contract coverage MUST be added if player-visible transport or endpoint interfaces change; CI merge gates MUST continue to require passing automated checks.
- **CR-006 (Traceability)**: User stories and requirements MUST trace to [UC-13](../../UCs/UC-13.md), [SC-13](../../SCs/SC-13.md), and [AT-13](../../ATs/AT-13.md).
- **CR-007 (Documentation)**: Player-facing and team documentation MUST describe when powerups can be used during a match, what rejection reasons can occur, how reconnecting clients return to the current authoritative state, which live-match UI elements require Storybook coverage, and which changed backend/frontend files require purpose comments or concise function-level documentation under the constitution.

### Assumptions

- This feature applies only to live multiplayer matches and does not define pre-match powerup selection behavior.
- The player's in-match powerup set for a match is already determined before gameplay begins.
- Powerup consumption, decrementing remaining uses after a successful activation, and post-activation event presentation may be specified in separate use cases and are not expanded here beyond the availability checks and user-visible outcomes required for UC-13.
- The authoritative match state can identify whether powerup use is currently permitted, whose turn it is if turn ownership matters, and which targets are valid for a requested powerup.
- Unless a specific powerup defines an override, the default activation window is the requesting player's own active turn before that turn's timer expires.
- A temporarily disconnected client can reconnect during the same match session and request the latest authoritative state.

### Dependencies

- Pre-match loadout assignment or equivalent match-start setup MUST provide the player's in-match powerup set before live play begins.
- Match-state validation rules MUST define each powerup's timing constraints and any targeting constraints.
- Match-state validation rules MUST define which powerups, if any, require canonical NHL relationship validation versus current-match-state-only validation.
- Multiplayer state distribution MUST support delivering current authoritative state to connected participants and resynchronizing reconnecting participants.
- Active match context MUST identify the requesting participant, affected participants, and whether the match still permits powerup use.

### Key Entities *(include if feature involves data)*

- **In-Match Powerup Request**: A player's request to activate a specific powerup during an active match, including the requested powerup and any target information required by the rules.
- **Powerup Eligibility State**: The current authoritative determination of whether a player's selected powerup is available and allowed at the present point in the match.
- **Powerup Activation Outcome**: The accepted or rejected result of a powerup request, including the reason for rejection or the authoritative state change produced by a successful activation.
- **Affected Match State**: The authoritative state visible to one or more participants after a powerup request is processed.
- **Reconnect Sync Snapshot**: The current authoritative match state delivered to a participant who reconnects after missing a live update.

### Terminology

- **Participant**: The canonical term for a user currently in the match, whether signed in or playing as a guest.
- **Player**: The participant-facing term used in user stories and user-visible wording.
- **Affected participant**: Any participant whose view of match state must reflect the accepted powerup outcome.

### Traceability Matrix

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|--------|--------|--------|
| FR-001 | User Story 1 Scenario 1 | AT-13-01 |
| FR-002 | User Story 1 Scenario 1 | AT-13-01 |
| FR-002a | User Story 1 Scenario 4 | AT-13-01 (powerup option presentation context) |
| FR-003 | User Story 1 Scenario 1; User Story 2 Scenario 1 | AT-13-01, AT-13-02 |
| FR-004 | User Story 1 Scenarios 1 and 3; User Story 2 Scenario 2 | AT-13-01, AT-13-03 |
| FR-004a | User Story 1 Scenario 3; User Story 2 Scenario 2 | AT-13-03 |
| FR-005 | User Story 1 Scenario 1; User Story 2 Scenario 3 | AT-13-01, AT-13-04 |
| FR-005a | User Story 1 Scenario 1; User Story 2 Scenario 3 | AT-13-04 baseline for targeted validation, plus graph-sensitive contract and integration coverage defined in `tasks.md` (T020-T024) |
| FR-006 | User Story 1 Scenario 1 | AT-13-01 |
| FR-006a | User Story 1 Scenarios 1 and 2 | AT-13-01 |
| FR-007 | User Story 1 Scenario 2 | AT-13-01 |
| FR-008 | User Story 2 Scenario 1 | AT-13-02 |
| FR-009 | User Story 2 Scenario 2 | AT-13-03 |
| FR-010 | User Story 2 Scenario 3 | AT-13-04 |
| FR-011 | User Story 2 Scenarios 1, 2, and 3 | AT-13-02, AT-13-03, AT-13-04 |
| FR-012 | User Story 2 Scenario 3 | AT-13-04 |
| FR-013 | User Story 3 Scenario 2 | AT-13-05 |
| FR-014 | User Story 3 Scenario 1 | AT-13-05 |
| FR-014a | User Story 3 Scenario 1 | AT-13-05 |
| FR-015 | User Story 3 Scenarios 1 and 2 | AT-13-05 |
| FR-016 | User Story 2 Scenario 4 | Task-defined unavailable-state contract and integration coverage in `tasks.md` (T020-T024), aligned to UC-13 and SC-13 rejection flow |
| FR-017 | User Story 3 Scenario 3 | Task-defined conflict-resolution contract and integration coverage in `tasks.md` (T028-T033), aligned to UC-13 and SC-13 conflict flow |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 30 valid in-match powerup activations, 100% are accepted only when availability, timing, and targeting rules are satisfied, and 100% produce the expected authoritative match-state change.
- **SC-002**: In acceptance testing of at least 20 exhausted-powerup attempts, 100% are rejected without any match-state change and 100% tell the player that no uses remain.
- **SC-003**: In acceptance testing of at least 20 out-of-window attempts and 20 invalid-target attempts, 100% are rejected without applying the effect, and 100% provide a rejection reason specific enough for the player to understand the next valid action.
- **SC-004**: In acceptance testing of at least 30 successful activations affecting connected participants, at least 95% of affected connected participants see the resulting state within 2 seconds of activation and 100% within 5 seconds.
- **SC-005**: In acceptance testing of at least 10 temporary-disconnect scenarios during successful powerup application, 100% of reconnecting affected clients return to the same current authoritative state as connected participants within 5 seconds of reconnect.
- **SC-006**: In moderated usability review of at least 20 players using in-match powerups, at least 90% can complete one valid activation and distinguish between the four primary player-visible rejection categories without facilitator help: no remaining uses, timing restriction, invalid target, and action unavailable in the current match state.
- **SC-007**: In acceptance testing of at least 20 nearly simultaneous conflicting activation attempts, 100% resolve to one authoritative winner using server-receipt order, and 0% leave participants with divergent match state.
