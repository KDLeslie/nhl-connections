# Feature Specification: Match Players Using ELO

**Feature Branch**: `028-elo-matchmaking`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-28 Match Players Using ELO for the NHL connections-oriented multiplayer game."

## Definitions

- **Competitive rating**: A player's current ELO-based skill value used to estimate match balance in ranked play.
- **Initial matchmaking band**: The starting allowed rating difference used when a player first enters the ranked queue.
- **Expanded matchmaking band**: A wider allowed rating difference applied after the initial search fails to find a suitable opponent.
- **Active allowed ELO band**: The currently enforced rating-difference limit for a queue request after applying either the initial matchmaking band or the latest expanded matchmaking band.
- **Compatible opponent set**: The currently queued players who satisfy the active rating band and other queue eligibility constraints for the same match request.
- **Best available connection quality**: The highest-ranked eligible connection-quality outcome defined by the product's existing connection-quality policy among opponents who already satisfy the active allowed ELO band and queue constraints; if multiple eligible opponents share that same top connection-quality outcome, the opponent with the smallest ELO difference is preferred.
- **Provisional or unrated player**: A ranked-eligible player whose rating history is not yet established enough for normal ELO pairing rules.
- **Provisional matchmaking rules**: The ranked matching rules applied to provisional or unrated players, requiring preference for suitable provisional or unrated opponents first and permitting established-rated opponents only when those same provisional rules allow it.
- **Match assignment attempt**: One selection of queued players for match creation before a playable session is successfully formed.
- **Preserved wait progress**: Requeue behavior that keeps the same queue request active after match-creation failure, retains the player's accumulated wait time, and does not reset that request's remaining timeout window.

## Assumptions

- This iteration covers ranked solo-queue matchmaking for head-to-head matches between two players.
- Ranked ELO matchmaking is available only to authenticated account holders with an eligible competitive profile; guest play remains outside this feature's scope.
- Connection compatibility, region, and other queue eligibility rules already exist and are consumed by this feature rather than redefined here.
- The product already has a configured policy for initial rating bands, expansion timing, maximum search widening, and queue timeout behavior; this feature specifies the player-visible behavior that follows that policy.
- If no suitable opponent is found before the configured queue timeout, the player is informed that no acceptable match was found and is not placed into a match automatically.
- Party matchmaking, custom lobbies, and manual opponent selection are out of scope for UC-28.

## Dependencies

- Ranked queue requests must capture the player's current eligibility and availability for matchmaking.
- The player's competitive rating context must be retrievable as established, provisional, or unrated before a standard ranked match is assigned.
- The game must be able to create a playable match session only after the selected player group is confirmed.
- Queue status must be available through an authoritative request-status read path, and real-time notifications must be available to inform players when the search is active, widened, delayed, requeued, matched, or unsuccessful.
- If a player's real-time queue-notification connection is interrupted while the request remains active, the player must be able to recover the current canonical queue state on reconnect without contradictory or duplicate queue outcomes.
- Match-creation recovery must be able to return selected players to the same ranked queue request without resetting that request's remaining timeout window.

## Clarifications

### Session 2026-03-08

- Q: After match creation fails for selected players, should the system automatically return them to queue and preserve their current wait progress, reset their wait progress, or require them to rejoin manually? → A: Automatically return selected players to queue and preserve their current wait progress.
- Q: When multiple opponents are available inside the active ELO band, should matchmaking prioritize the closest ELO match, the best connection quality, or a mixed tradeoff? → A: Prioritize the best connection-quality match as long as ELO remains within the active allowed band.
- Q: For provisional or unrated players, should matchmaking prefer only other provisional players, treat them the same as established players, or prefer provisional opponents first but allow established opponents when needed? → A: Prefer provisional or unrated opponents first, but allow established opponents under provisional matchmaking rules when needed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find a Balanced Ranked Opponent (Priority: P1)

As a ranked player entering the matchmaking queue, I want the system to pair me with an opponent whose skill level is within an acceptable range and whose connection quality is suitable for live play so the resulting match feels competitive and playable.

**Why this priority**: Balanced ELO-based pairing is the primary value of UC-28. Without it, ranked matchmaking does not deliver a credible competitive experience.

**Independent Test**: Can be fully tested by placing a rated player into ranked queue with multiple compatible opponents already available inside the initial rating band and verifying that the chosen opponent stays inside the allowed ELO band while favoring the best available connection quality.

**Acceptance Scenarios**:

1. **Given** a player enters ranked queue and a compatible opponent already exists within the initial matchmaking band and connection constraints, **When** the matchmaking service evaluates active queue entries, **Then** it selects a balanced opponent using the player's current ELO and compatible connection constraints and creates a match for the selected players.
2. **Given** multiple compatible opponents exist within the active rating band, **When** the system forms a match, **Then** it prefers the opponent with the best available connection quality as long as that opponent remains inside the active allowed ELO band.
3. **Given** a player has been selected for a match and match creation succeeds, **When** the session is ready, **Then** both selected players are notified and moved into the created match.

---

### User Story 2 - Keep Searching When No Initial Opponent Fits (Priority: P2)

As a ranked player waiting in queue, I want the search to widen gradually when no immediate balanced opponent is available so I still have a fair chance to get a match without being matched too loosely right away.

**Why this priority**: Search expansion is the main fallback that turns matchmaking from a one-shot search into a usable queue experience for players who are online during quieter periods.

**Independent Test**: Can be fully tested by placing a player into ranked queue with no initial opponent in range, then adding or exposing a compatible opponent only after the allowed rating band widens and verifying that the player is either matched under the widened rules or receives a no-match outcome at timeout.

**Acceptance Scenarios**:

1. **Given** a player enters ranked queue and no compatible opponent exists in the initial matchmaking band, **When** the initial search completes without a match, **Then** the system keeps the player queued and widens the allowed rating band over time according to policy.
2. **Given** the rating band has widened and a compatible opponent now falls within the active band, **When** the next search cycle runs, **Then** the system may form a match using that widened band.
3. **Given** no suitable opponent is found before the configured queue timeout, **When** the search window ends, **Then** the player is informed that no acceptable match was found and is not placed into a poorly balanced match.
4. **Given** a queued player loses the real-time notification connection while the queue request remains active, **When** the player reconnects and the client resynchronizes, **Then** the player can recover the current canonical queue state without creating a new queue request or receiving contradictory or duplicate queue outcomes.

---

### User Story 3 - Match Provisional or Unrated Players Fairly (Priority: P3)

As a ranked player without an established rating, I want the queue to use provisional matchmaking rules for me so I can still find appropriate ranked opponents instead of being excluded from competitive play.

**Why this priority**: Ranked matchmaking must support new or still-calibrating players, otherwise competitive onboarding breaks even when the queue is otherwise functioning.

**Independent Test**: Can be fully tested by placing a provisional or unrated player into ranked queue with both provisional and established candidate opponents and verifying that the system prefers a provisional opponent first but can still match an established opponent when provisional matchmaking rules allow it.

**Acceptance Scenarios**:

1. **Given** a provisional or unrated player enters ranked queue and one or more provisional opponents are available under the active search rules, **When** the matchmaking service evaluates the request, **Then** it prefers those provisional opponents before considering established-rated opponents.
2. **Given** a provisional or unrated player has no suitable provisional opponent available, **When** an established-rated opponent is allowed by the provisional matchmaking rules, **Then** the player may be matched against that established-rated opponent without being treated as an established-rated player.

---

### User Story 4 - Recover Cleanly When Match Creation Fails (Priority: P4)

As a player who has already been selected for a ranked match, I want the system to recover cleanly if match creation fails so I am returned to matchmaking instead of being left in a broken or ambiguous state.

**Why this priority**: Matchmaking is not complete until a playable match exists. Clean recovery protects player trust and prevents selected players from disappearing from the queue.

**Independent Test**: Can be fully tested by allowing matchmaking to choose a valid player pair, forcing match creation to fail, and verifying that both players are automatically returned to queue with their wait progress preserved, receive a delay message, and do not enter a broken session.

**Acceptance Scenarios**:

1. **Given** matchmaking has selected a balanced player pair, **When** match creation fails before a playable session is established, **Then** the selected players are automatically returned to queue with their current wait progress preserved, the matchmaking search continues according to retry policy, and the players are informed of the delay instead of entering a broken match.
2. **Given** match creation fails for a selected pair, **When** the system recovers, **Then** no partial or unusable match remains active for either selected player.

### Edge Cases

- A player reaches the maximum queue wait window without any suitable opponent; the system must end the search cleanly rather than forcing an unbalanced match.
- A provisional or unrated player is the only available candidate for an established player; the system must use the configured provisional policy, preferring provisional opponents first but allowing established opponents when the provisional rules permit it.
- A selected opponent becomes unavailable, leaves queue, or loses eligibility while match creation is in progress; the attempted match must be abandoned before a session starts.
- Multiple search cycles identify the same player at nearly the same time; a player must not be assigned to more than one match assignment attempt at once.
- Match creation fails after players were temporarily reserved for pairing; those players must become eligible again with their existing wait progress preserved and without remaining stuck in a hidden selected state.
- A player receives a no-match outcome after timeout and later re-enters queue; the new queue request must be treated as a fresh search rather than automatically reusing an expired assignment attempt.
- A guest user, unauthenticated player, or otherwise ineligible player attempts to enter ranked ELO matchmaking; the request must be rejected without creating a ranked queue request.
- A queued player's real-time notification connection drops and later reconnects while the same queue request remains active; the player must recover the current canonical queue state without duplicate or contradictory queue outcomes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow an eligible ranked player to enter the ELO-based matchmaking queue with the player's current competitive rating context and queue eligibility constraints.
- **FR-001a**: The system MUST reject ranked ELO matchmaking entry for any guest, unauthenticated, or otherwise ineligible player and MUST NOT create a ranked queue request for that rejected attempt.
- **FR-002**: The system MUST retrieve the player's current rating status as established, provisional, or unrated before applying standard ranked matchmaking rules.
- **FR-003**: The system MUST search only among currently active queue entries that satisfy the active rating band and other queue compatibility rules for the same ranked mode.
- **FR-004**: When at least one compatible opponent exists within the initial matchmaking band, the system MUST select an opponent using the player's ELO-based balance criteria and proceed to match assignment.
- **FR-004a**: When more than one compatible opponent exists within the active matchmaking band, the system MUST prefer the opponent with the best available connection quality as long as that opponent remains within the active allowed ELO band.
- **FR-004b**: If multiple compatible opponents share the same best available connection-quality outcome inside the active allowed ELO band, the system MUST prefer the opponent with the smallest ELO difference among those tied candidates.
- **FR-005**: The system MUST create a playable ranked match only after a valid opponent set has been selected and confirmed as still eligible.
- **FR-006**: When no compatible opponent exists within the initial matchmaking band, the system MUST keep the player in queue and widen the allowed rating band over time according to the configured expansion policy until a match is found or the queue request times out.
- **FR-006a**: If a queue request returns to search after a match-creation failure, the same queue request MUST keep its accumulated wait progress and remaining timeout window and MUST resume search without requiring the player to rejoin manually.
- **FR-007**: If the queue request reaches its configured timeout without a suitable opponent, the system MUST end the request without creating a match and MUST communicate that no acceptable match was found.
- **FR-008**: The system MUST apply configured provisional matchmaking rules to provisional or unrated players instead of treating them as established-rated players.
- **FR-008a**: When a provisional or unrated player is in queue, the system MUST prefer a suitable provisional or unrated opponent first and MAY consider an established-rated opponent only when the provisional matchmaking rules allow it.
- **FR-009**: When a provisional or unrated player is matched successfully, the system MUST do so without treating that player as if an established ELO already exists.
- **FR-010**: After a valid opponent set is selected and match creation succeeds, the system MUST notify the selected players and move only those players into the created match.
- **FR-010a**: The system MUST provide an authoritative request-status view for the current ranked queue request and MUST provide real-time queue and assignment notifications for that request, and both surfaces MUST use the same canonical queue-state outcomes.
- **FR-010b**: If a player's real-time queue-notification connection is interrupted while the queue request remains active, the system MUST allow the player to recover the current canonical queue-request state on reconnect without creating a new queue request and without duplicate or contradictory queue outcomes.
- **FR-011**: If match creation fails after players are selected, the system MUST return all selected players to the same queue request, preserve their current wait progress, inform them of the delay, and MUST NOT leave them in a broken or partial match.
- **FR-011a**: After match-creation failure, the system MUST re-enter the affected players into search automatically on the next available matchmaking cycle, using the same queue request, preserved wait progress, and unchanged remaining timeout window unless the request has already reached timeout.
- **FR-012**: The system MUST prevent any player from being committed to more than one active match assignment attempt at the same time.
- **FR-013**: If a selected player's availability or queue eligibility changes before match creation succeeds, the system MUST abandon that assignment attempt and MUST NOT start a partial match with absent or ineligible players.
- **FR-014**: The system MUST keep ELO-based matchmaking scoped to the current ranked queue request and MUST NOT alter player ratings as part of match formation.
- **FR-015**: The system MUST record failed match assignment attempts, queue timeouts, and match creation failures in a way that supports operational review without exposing sensitive player information in player-facing messages.
- **FR-016**: Player-facing queue and delay messaging for active search, expanded search, timeout, and recovery outcomes MUST use consistent terminology so players can understand what happened to their ranked queue request.
- **FR-016a**: Player-facing ranked queue status, timeout, and recovery messaging MUST remain accessible to keyboard-only and screen-reader users and MUST use canonical terminology that preserves the same meaning when localized.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping queue evaluation, rating retrieval, opponent selection, and match creation decisions in backend-owned matchmaking flows while limiting frontend responsibility to queue entry, queue status, and player notifications.
- **CR-002 (Data Boundaries)**: The feature MUST keep persistent ELO ownership in SQLite-backed account or profile data; Neo4j ownership for NHL teammate graph validation remains unchanged.
- **CR-003 (Security)**: Ranked ELO matchmaking MUST require an eligible authenticated `registered_user`, MUST keep `guest_user` outside persistent ranked matchmaking, MUST avoid introducing any special `admin` matchmaking advantage, and MUST not expose secrets in queue or failure messaging.
- **CR-004 (Real-Time Integrity)**: Matchmaking selection and pre-match session creation MUST remain server-authoritative, and if player availability changes before match start the system MUST invalidate the assignment attempt and re-evaluate rather than starting an inconsistent match.
- **CR-005 (Testing and CI)**: Automated coverage before merge MUST include standard balanced matching, widening-search behavior, provisional or unrated matchmaking, failed match creation recovery, duplicate-assignment prevention, and queue-timeout outcomes.
- **CR-006 (Traceability)**: User stories and requirements MUST map to [UC-28](../../UCs/UC-28.md), [SC-28](../../SCs/SC-28.md), and [AT-28](../../ATs/AT-28.md).
- **CR-007 (Documentation)**: Ranked queue guidance and player-facing help text MUST explain fair-match search, widened-search behavior, provisional or unrated handling, and delay or timeout outcomes introduced by this feature.

### Key Entities *(include if feature involves data)*

- **Ranked Queue Entry**: One player's active request to be matched in ranked mode, including rating context, eligibility, and wait status.
- **Matchmaking Band**: The currently allowed rating range being used to decide whether two queue entries may be paired.
- **Match Candidate**: The temporary player grouping selected as a possible match before a playable session is confirmed.
- **Match Assignment Outcome**: The final result of one assignment attempt, such as match created, still searching, timed out, or creation failed and players returned to queue with preserved wait progress.

### Traceability Matrix

| Item | Maps To |
|------|---------|
| User Story 1 | UC-28 Main Success Scenario; SC-28 Main Success Scenario Narrative; AT-28-01 |
| User Story 2 | UC-28 Extension 3a; SC-28 Alternative Scenario 3a; AT-28-02 |
| User Story 3 | UC-28 Extension 2a; SC-28 Alternative Scenario 2a; AT-28-03 |
| User Story 4 | UC-28 Extension 5a; SC-28 Alternative Scenario 5a; AT-28-04 |
| Edge Cases 1-8 | Supplementary queue timeout, reconnect-resync, availability-change, duplicate-assignment, and expired-request validation defined during planning |

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|-------------|------------------------|-----------------------------------------------|
| FR-001 | User Story 1 Scenario 1; User Story 3 Scenario 1 | AT-28-01, AT-28-03 |
| FR-001a | Edge Case 7 | Ranked-access denial validation defined during planning |
| FR-002 | User Story 1 Scenario 1; User Story 3 Scenario 1-2 | AT-28-01, AT-28-03 |
| FR-003 | User Story 1 Scenario 1-2; User Story 2 Scenario 1-2 | AT-28-01, AT-28-02 |
| FR-004 | User Story 1 Scenario 1 | AT-28-01 |
| FR-004a | User Story 1 Scenario 2 | Opponent-priority validation for connection quality within ELO band defined during planning |
| FR-004b | User Story 1 Scenario 2 | Tied-connection-quality ELO tie-break validation defined during planning |
| FR-005 | User Story 1 Scenario 3; User Story 4 Scenario 1-2 | AT-28-01, AT-28-04 |
| FR-006 | User Story 2 Scenario 1-2 | AT-28-02 |
| FR-006a | User Story 4 Scenario 1; Edge Case 5-6 | Preserved-timeout-and-wait-progress validation defined during planning |
| FR-007 | User Story 2 Scenario 3; Edge Case 1 | AT-28-02 plus timeout messaging validation defined during planning |
| FR-008 | User Story 3 Scenario 1-2 | AT-28-03 |
| FR-008a | User Story 3 Scenario 1-2; Edge Case 2 | Provisional-opponent preference validation defined during planning |
| FR-009 | User Story 3 Scenario 2; Edge Case 2 | AT-28-03 plus provisional-status integrity validation defined during planning |
| FR-010 | User Story 1 Scenario 3 | AT-28-01 |
| FR-010a | User Story 1 Scenario 3; User Story 2 Scenario 4; User Story 4 Scenario 1 | Queue-status read plus event consistency validation defined during planning |
| FR-010b | User Story 2 Scenario 4; Edge Case 8 | Queue-notification reconnect and canonical-state resync validation defined during planning |
| FR-011 | User Story 4 Scenario 1-2; Edge Case 5 | AT-28-04 plus wait-progress preservation validation defined during planning |
| FR-011a | User Story 4 Scenario 1; User Story 4 Scenario 2 | Automatic requeue-on-next-cycle validation defined during planning |
| FR-012 | Edge Case 4 | Duplicate-assignment prevention validation defined during planning |
| FR-013 | User Story 4 Scenario 1-2; Edge Case 3 | Availability-change recovery validation defined during planning |
| FR-014 | User Story 1 Scenario 1-3 | Match-formation scope validation defined during planning |
| FR-015 | User Story 4 Scenario 1-2; Edge Case 1 | Operational review validation defined during planning |
| FR-016 | User Story 2 Scenario 1-3; User Story 4 Scenario 1 | Queue-state terminology validation defined during planning |
| FR-016a | User Story 2 Scenario 3; User Story 4 Scenario 1 | Accessibility and localization validation defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 ranked queue entries where a suitable opponent is already available inside the initial matchmaking band, at least 95% produce a created match within 15 seconds, and 100% of formed matches use an opponent who falls within the active allowed rating band at the moment of assignment.
- **SC-002**: In acceptance testing of at least 30 ranked queue entries where no suitable opponent exists initially but one becomes eligible after search expansion, 100% widen the allowed rating band according to policy, and at least 90% result in a created match before the queue request reaches timeout.
- **SC-003**: In acceptance testing of at least 30 ranked queue entries that reach timeout without any suitable opponent, 100% end without placing the player into a match, and 100% provide a clear no-match outcome.
- **SC-004**: In acceptance testing of at least 30 ranked queue entries involving provisional or unrated players, 100% apply provisional matchmaking rules, at least 90% choose a suitable provisional opponent first when one is available, and 0% reject an otherwise eligible player solely because the player lacks an established ELO when provisional policy allows a match.
- **SC-005**: In acceptance testing of at least 30 simulated match creation failures after player selection, 100% automatically return all selected players to queue with preserved wait progress within 5 seconds, and 0% leave players inside a partial or unusable match.
- **SC-006**: In acceptance testing of at least 50 overlapping matchmaking searches, 0% assign the same player to more than one active match assignment attempt at the same time.
- **SC-007**: In moderated review with at least 20 ranked players, at least 90% can correctly tell whether their queue request is still searching, has widened its search, has been delayed, or has ended without a match.
- **SC-008**: In acceptance testing of at least 20 simulated queue-notification disconnects during active queue requests, 100% recover the current canonical queue state within 5 seconds of reconnect, and 0% produce duplicate or contradictory queue outcomes for the same request.
