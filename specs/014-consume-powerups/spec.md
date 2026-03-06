# Feature Specification: Consume Powerups on Use

**Feature Branch**: `014-consume-powerups`  
**Created**: 2026-03-06  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-14, Consume Powerups on Use, for the NHL connections-oriented multiplayer game."

## Clarifications

### Session 2026-03-06

- Q: Which final outcome should the system prefer when a powerup effect was tentatively applied but consumption finalization fails? → A: Roll back the tentative effect and keep the remaining count unchanged.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Spend a Powerup After a Successful Use (Priority: P1)

As a player in an active multiplayer match, I want a successful powerup use to reduce my remaining count immediately so the match stays fair and I always know how many uses I have left.

**Why this priority**: This is the primary value of UC-14. If successful uses do not consume inventory exactly once, match balance and player trust break down.

**Independent Test**: Can be fully tested by starting an active match, giving a player available powerup inventory, performing a valid powerup use, and verifying that the effect is applied, one use is consumed, the event is recorded, and the updated count is shown in match state.

**Main flow summary**: The player activates a powerup, the system verifies that a use remains, applies the effect to authoritative match state, decrements the remaining count, records the consumption event, and updates player interfaces with the new count.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where a player has at least one remaining use of a valid powerup, **When** the player activates that powerup and the use succeeds, **Then** the system applies the powerup effect, reduces the remaining count by exactly one, records the consumption event, and updates match state to show the new count.
2. **Given** an active multiplayer match where a player has exactly one remaining use of a valid powerup, **When** the player activates that powerup successfully, **Then** the system applies the effect, reduces the remaining count to zero, and shows that the powerup is now exhausted for that player.
3. **Given** an active multiplayer match where one powerup use has already been accepted for a player, **When** the same accepted outcome is retried, replayed after reconnect, or delivered again to that player's client, **Then** the system preserves the original outcome without consuming an additional use.

---

### User Story 2 - Keep Inventory Unchanged on Rejected Use (Priority: P2)

As a player attempting to use a powerup, I want rejected or invalid uses to leave my inventory unchanged so I do not lose a powerup when no valid effect was granted.

**Why this priority**: Players need confidence that inventory is only consumed for accepted uses. Incorrect decrements would create obvious fairness issues and support disputes.

**Independent Test**: Can be tested by attempting to use an exhausted powerup and by triggering an apply-time validation failure, then verifying that no effect is applied and the remaining count does not change.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where a player's selected powerup has no remaining uses, **When** the player attempts to activate it, **Then** the system rejects the request, tells the player that the powerup is exhausted, and leaves both the effect state and remaining count unchanged.
2. **Given** an active multiplayer match where a player has remaining inventory for a selected powerup, **When** final apply-time checks determine that the powerup can no longer be used in the current state, **Then** the system rejects the request, does not apply the effect, does not reduce the remaining count, and informs the player that the use failed.

---

### User Story 3 - Resolve Partial Failures Without Silent Mismatch (Priority: P3)

As a player or operator monitoring a live match, I want any post-activation consumption failure to end in one consistent authoritative outcome so the match does not continue with a hidden mismatch between the powerup effect and the remaining count.

**Why this priority**: Partial failures are less common than standard activation outcomes, but they are high risk because they can corrupt fairness and make later disputes hard to resolve.

**Independent Test**: Can be tested by simulating a failure after the effect is applied but before consumption is fully recorded, then verifying that the system applies its configured recovery policy, preserves one authoritative result, and surfaces the failure for follow-up.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where a valid powerup effect is applied successfully, **When** the follow-up consumption update fails before the use is finalized, **Then** the system rolls back the tentative effect, keeps the remaining count unchanged, and returns the match to the last consistent authoritative state.
2. **Given** a consumption failure occurs after a powerup effect was tentatively applied, **When** recovery handling completes, **Then** the system records the incident for review, alerts operations, surfaces the final authoritative outcome to affected participants, and does not continue the match with a silent mismatch.

### Edge Cases

- A player's remaining count changes between opening the powerup controls and submitting the use request, so the last visible count is stale at decision time.
- A successful use consumes the player's final remaining copy of that powerup and must immediately show zero remaining uses.
- A player retries or receives repeated client confirmation after one successful use; the same accepted use must not consume more than one count.
- Recovery handling completes after a temporary delay; players must see only the final authoritative outcome rather than an unresolved intermediate mismatch.
- A consumption event is reviewable for match disputes even when the powerup becomes exhausted on that same use.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST verify the selected powerup's remaining use count at the moment a use request is finalized.
- **FR-002**: The system MUST consume exactly one remaining use of a powerup when, and only when, that powerup use is accepted and its effect is applied to authoritative match state.
- **FR-003**: The system MUST update the authoritative match state so the requesting player's remaining count for the used powerup reflects the post-consumption value immediately after a successful use is finalized.
- **FR-004**: The system MUST record each successful powerup consumption event in the match's reviewable activity history.
- **FR-005**: The system MUST communicate the updated remaining count for a successfully used powerup to the requesting player and to any other affected participant whose match view includes that inventory information.
- **FR-005a**: The requesting player MUST receive an explicit consumed outcome message that states the powerup use was finalized and shows the resulting remaining count, including when that count reaches zero.
- **FR-006**: If the selected powerup has no remaining uses, the system MUST reject the activation request, MUST NOT apply the effect, and MUST NOT change the remaining count.
- **FR-006a**: Exhausted-powerup rejection messaging MUST tell the requesting player that no use was consumed and that the current remaining count is unchanged.
- **FR-007**: If apply-time validation fails before the powerup effect is accepted, the system MUST NOT consume inventory and MUST leave the remaining count unchanged.
- **FR-007a**: Apply-time validation rejection messaging MUST tell the requesting player that the powerup effect was not accepted and that no use was consumed.
- **FR-008**: If a failure occurs after a powerup effect is tentatively applied but before consumption is fully finalized, the system MUST roll back the tentative effect, keep the remaining count unchanged, and restore one authoritative consistent outcome.
- **FR-008a**: Recovery handling for this feature MUST prefer rollback over forced consumption or unresolved pause states, and the final authoritative state MUST never leave a powerup effect applied without the corresponding consumption.
- **FR-009**: The system MUST surface a player-visible final outcome after recovery handling so affected participants know whether the tentative effect was rolled back, what remaining count is in force, and that the recovery result is the final authoritative state for that use.
- **FR-010**: The system MUST record post-activation consumption failures and alert operations for operational or match-review follow-up.
- **FR-010a**: Every rollback recovery incident MUST dispatch an operator-visible alert before the incident is considered handled.
- **FR-011**: A single accepted powerup use MUST reduce the remaining count at most once, even if the client retries, reconnects, or receives repeated delivery of the same outcome.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: This feature MUST preserve the separation between gameplay UI, backend match orchestration, inventory ownership rules, and match-review responsibilities, with changes limited to in-match powerup consumption surfaces and authoritative match services.
- **CR-002 (Data Boundaries)**: The feature MUST keep account and profile ownership in SQLite-backed identity scope, keep NHL teammate and relationship validation in Neo4j-backed gameplay graph scope, and treat in-match powerup counts, consumption outcomes, and recovery handling as session-domain runtime state.
- **CR-003 (Security)**: Powerup consumption behavior and resulting match-state visibility MUST be limited to authorized match participants under `registered_user` and `guest_user` roles, while any operational review of failed consumption handling MUST remain restricted to approved `admin` workflows; secrets and credentials remain outside source control.
- **CR-004 (Real-Time Integrity)**: Consumption MUST remain subordinate to one server-authoritative match outcome so connected and reconnecting participants converge on the same final effect state and remaining count after successful use, rejection, or recovery handling.
- **CR-005 (Testing and CI)**: Automated coverage for this feature MUST include integration tests for successful consumption, exhausted inventory rejection, apply-time validation rejection, and partial-failure recovery, plus contract coverage if the player-visible match-state or activity-history interfaces change; all required checks MUST pass in CI before merge.
- **CR-006 (Traceability)**: This specification MUST trace its user stories and requirements to [UC-14](../../UCs/UC-14.md), [SC-14](../../SCs/SC-14.md), and [AT-14](../../ATs/AT-14.md).
- **CR-007 (Documentation)**: Player-facing and team documentation MUST explain that successful uses consume one remaining powerup, rejected uses do not consume inventory, recovery handling preserves one final authoritative outcome, and any changed gameplay UI elements require updated purpose comments, concise function-level docs, and Storybook coverage where applicable.

### Assumptions

- This feature applies only to active multiplayer matches and only to powerups that have already been assigned to a player before gameplay begins.
- Each successful use consumes exactly one remaining count of the chosen powerup.
- Eligibility, timing, and targeting rules for whether a powerup may be used are defined by earlier in-match powerup behavior and are only referenced here insofar as they affect whether consumption should occur.
- If consumption finalization fails after a tentative effect is applied, the feature resolves that failure by rolling back the tentative effect and leaving the remaining count unchanged.
- Match state already has a reviewable activity history or equivalent audit surface for successful consumption events and failure incidents.

### Dependencies

- The player-facing activation endpoint remains the only player action for this feature; consumption finalization is an internal authoritative processing stage of that same activation request, not a separate player action.
- In-match powerup activation behavior MUST determine whether a submitted use is accepted before this feature finalizes consumption.
- Match state MUST expose the player's current remaining count for each in-match powerup that can be viewed during the match.
- Match-review or activity-history behavior MUST support recording successful consumption events and recovery incidents.
- Operational monitoring behavior MUST support generating an operator-visible alert when post-activation consumption finalization fails.
- Live match synchronization behavior MUST distribute the final authoritative outcome to affected participants whenever successful use or recovery handling changes the shared match view, and MUST return requester-only rejection outcomes when no shared match state changed.

### Outcome Ownership

- **Participant-visible inventory outcome**: Owned by authoritative match state and participant-facing inventory update delivery so the requesting player, and any other participant whose match view includes that inventory, see the final remaining count in force.
- **Match-log outcome**: Owned by the match-review/activity-history surface that records each successfully consumed powerup use.
- **Recovery-incident outcome**: Owned by recovery incident tracking and operational monitoring so rollback handling and alert dispatch remain reviewable without creating an admin gameplay bypass.

### Key Entities *(include if feature involves data)*

- **Remaining Powerup Count**: The current number of uses a specific player still has for a specific in-match powerup during an active match.
- **Powerup Consumption Event**: The reviewable record that one accepted powerup use reduced the player's remaining count by one.
- **Consumption Finalization Outcome**: The authoritative accepted, rejected, or recovered result of a powerup use after the system determines whether inventory should change.
- **Recovery Incident**: A recorded partial-failure event where tentative effect application required consistency handling before play could continue under one authoritative outcome.

### Terminology

- **Tentative effect**: A powerup effect that has been provisionally applied during processing but is not yet safe to treat as the final authoritative outcome until consumption handling succeeds or recovery completes.
- **Configured consistency policy**: The rule for this feature that rolls back the tentative effect and preserves the prior remaining count when effect application and consumption finalization do not both complete normally.
- **Consumption finalized**: The point at which one activation request has reached its single authoritative outcome for that semantic use, whether that outcome is successful consumption, explicit rejection, or rollback recovery.
- **Affected participant**: The requesting player, plus any other participant whose live match view must reflect the resulting powerup state or remaining-count change.
- **Player-visible final outcome**: The participant-facing message and live state update that confirm whether the use was consumed, rejected without consumption, or rolled back after recovery handling.
- **Semantic use identity**: The authoritative identity for one intended powerup use, reused to prevent duplicate delivery, retry, or reconnect replay from decrementing inventory more than once.

### Traceability Matrix

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|--------|--------|--------|
| FR-001 | User Story 1 Scenario 1; User Story 2 Scenario 1 | AT-14-01, AT-14-02 |
| FR-002 | User Story 1 Scenarios 1 and 2 | AT-14-01 |
| FR-003 | User Story 1 Scenarios 1 and 2 | AT-14-01 |
| FR-004 | User Story 1 Scenario 1 | AT-14-01 |
| FR-005 | User Story 1 Scenarios 1 and 2 | AT-14-01 |
| FR-005a | User Story 1 Scenarios 1 and 2 | AT-14-01 |
| FR-006 | User Story 2 Scenario 1 | AT-14-02 |
| FR-006a | User Story 2 Scenario 1 | AT-14-02 |
| FR-007 | User Story 2 Scenario 2 | AT-14-04 |
| FR-007a | User Story 2 Scenario 2 | AT-14-04 |
| FR-008 | User Story 3 Scenario 1 | AT-14-03 |
| FR-008a | User Story 3 Scenario 1 | AT-14-03 |
| FR-009 | User Story 3 Scenarios 1 and 2 | AT-14-03 |
| FR-010 | User Story 3 Scenario 2 | AT-14-03 |
| FR-010a | User Story 3 Scenario 2 | AT-14-03 |
| FR-011 | User Story 1 Scenario 3 | AT-14-01 baseline plus Quickstart §6 exact-once supplementary regression coverage for duplicate delivery, retry, and reconnect replay |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 30 successful powerup uses, 100% apply the intended effect, reduce the remaining count by exactly one, and add a reviewable consumption event.
- **SC-002**: In acceptance testing of at least 20 exhausted-powerup attempts, 100% are rejected without any effect being applied and 100% leave the remaining count unchanged.
- **SC-003**: In acceptance testing of at least 20 apply-time validation failures, 100% leave both the effect state and remaining count unchanged.
- **SC-004**: In acceptance testing of at least 15 simulated post-activation consumption failures, 100% resolve to one consistent authoritative outcome and 0% leave a silent mismatch between the applied effect and the remaining count.
- **SC-004a**: In the same simulated post-activation consumption failures, 100% generate an operator-visible alert before the corresponding rollback recovery incident is considered handled.
- **SC-005**: In acceptance testing of at least 30 successful consumptions whose remaining count is visible in-match, at least 95% show the updated count to affected participants within 2 seconds and 100% within 5 seconds.
- **SC-006**: In moderated review of at least 20 players using in-match powerups, at least 90% can correctly tell from the player-visible final outcome whether a powerup was consumed, rejected without consumption, or rolled back after recovery handling.
- **SC-007**: In acceptance testing of at least 15 duplicate-delivery, client-retry, or reconnect-replay cases after one successful powerup use, 100% preserve the original outcome and 0% reduce the remaining count more than once.
