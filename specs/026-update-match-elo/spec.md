# Feature Specification: Update ELO After Match Outcomes

**Feature Branch**: `026-update-match-elo`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-26 Update ELO After Match Outcomes for the NHL connections-oriented multiplayer game."

## Definitions

- **Ranked match result**: The final server-validated outcome of a competitive multiplayer match that is eligible for rating processing.
- **Finalized valid result**: An authoritative ranked result that has been confirmed as eligible for rating changes and is not currently invalidated or under adjudication.
- **Rating delta**: The amount a player's persistent ELO increases or decreases after one ranked result is processed.
- **Pending rating update**: A temporary state where the correct delta has been determined but final persistence or adjudication is not yet complete.
- **Provisional participant**: A ranked player whose rating status requires the configured provisional policy instead of only the standard rating policy.
- **Adjudication hold**: A blocked rating-update state used when a match result is invalidated or under review.
- **Missing rating state hold**: A blocked rating-update state used when any participant's current rating information cannot be retrieved or validated, preventing the whole match from reaching a final ELO outcome.

## Assumptions

- UC-26 begins only after the authoritative match-result flow has determined whether a ranked outcome is valid, invalidated, or pending adjudication.
- The competitive rating policies that define expected-outcome calculations, standard deltas, provisional handling, and match-count thresholds already exist outside this specification.
- Ranked participants in this feature are authenticated registered players with account-linked persistent ratings or provisional status; guest sessions are not eligible for ranked ELO updates.
- This iteration covers ranked head-to-head matches with exactly two participating players.
- This feature covers updating and showing post-match rating outcomes, not broader leaderboard reordering or matchmaking recalibration beyond the stored ELO change itself.
- If a persistence failure occurs after deltas are determined, the system can safely retry without creating duplicate rating changes for the same finalized match.
- If the authoritative ranked rules already permit a finalized draw outcome, UC-26 applies the configured rating policy to that draw; contested or abandoned results remain out of scope unless upstream finalization first normalizes them into `finalized_valid`, `invalidated`, or `under_adjudication`.

## Dependencies

- Authoritative ranked match finalization must provide one canonical outcome for the match before rating processing begins.
- Persistent player rating records from the competitive profile/account domain must be available for retrieval and storage.
- The post-match player experience must support showing finalized rating changes or pending/adjudication status after ranked results.
- Retryable persistence recovery must continue until storage succeeds or the match enters adjudication; missing-rating-state holds and adjudication holds require explicit issue resolution before rating processing may resume.
- Operational reliability policies must define incident handling for failed rating persistence, adjudication holds, missing-rating-state holds, and duplicate-application suppression.

## Clarifications

### Session 2026-03-08

- Q: If any participant's current rating cannot be retrieved at match finalization, should the system hold the entire match's ELO update or only that participant's update? → A: Hold ELO updates for all participants until every participant's current rating state is available.
- Q: In post-match results, should players see only their own rating outcome or also their opponent's rating outcome? → A: Each player sees only their own rating delta and updated ELO in post-match results.
- Q: If a match is invalidated while rating processing is already underway, should already-applied rating writes be undone so the whole match returns to a non-final state? → A: Undo or neutralize any already-applied rating writes so the whole match returns to a non-final pending or adjudication state.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Apply Fair Rating Changes After Ranked Results (Priority: P1)

As a ranked player after the game server finalizes a valid competitive match, I want my ELO to change according to the final outcome so my rating reflects whether I won or lost.

**Why this priority**: This is the core user value of UC-26. Without outcome-driven ELO updates, ranked play cannot maintain credible progression or competitive trust.

**Independent Test**: Can be fully tested by completing a valid ranked match between players with existing ratings, finalizing the result, and verifying that one rating delta per participant is calculated, persisted, and shown in post-match results.

**Acceptance Scenarios**:

1. **Given** the game server has finalized a ranked match with a valid authoritative result and all participants have established ratings, **When** the rating service retrieves current ELO values and processes the result, **Then** the system calculates expected outcomes and outcome-driven deltas, applies the rating changes, stores each participant's updated ELO in player profiles once, and shows each player only their own new rating and delta in the post-match experience.
2. **Given** a ranked match result has been processed successfully, **When** a participating player later opens another rating-bearing competitive context, **Then** the same updated ELO is shown as the player's current rating.
3. **Given** a ranked match produces a winner and loser with different pre-match ELO values, **When** the result is processed, **Then** the resulting deltas follow the configured competitive rating policy rather than a fixed win-loss amount.

---

### User Story 2 - Protect Rating Integrity When Finality or Storage Is Uncertain (Priority: P2)

As a ranked player whose match result is under review or whose rating update cannot yet be stored, I want the system to avoid misleading rating changes so my standing is not shown incorrectly.

**Why this priority**: Competitive trust depends not only on normal updates but also on refusing to publish incorrect updates when the result is invalid or persistence is incomplete.

**Independent Test**: Can be fully tested by first invalidating a ranked result before rating processing and then simulating a persistence failure for one participant after deltas are determined, confirming that adjudication or pending states appear and no incorrect final rating is committed.

**Acceptance Scenarios**:

1. **Given** a ranked match result is invalidated before or during rating finalization, **When** post-match rating processing is attempted or already underway, **Then** the system returns the whole match to an adjudication or pending state, withholds final ELO changes for all participants, and shows status instead of final deltas.
2. **Given** rating deltas have been calculated for a valid ranked result, **When** persistence fails for one or more participants, **Then** successful writes remain accurate, failed writes are marked pending, and the system retries without silently dropping any rating change.
3. **Given** a previously pending rating update later persists successfully, **When** the affected player views the completed result or current rating, **Then** the final stored ELO reflects exactly one application of that match outcome.
4. **Given** a ranked match was held under adjudication and is later confirmed as a finalized valid result, **When** rating processing resumes, **Then** the system recomputes or reuses the authoritative rating inputs for that same match, applies at most one final rating change per participant, and replaces the non-final state with the correct finalized player-visible outcome.

---

### User Story 3 - Handle New or Provisional Ranked Participants Correctly (Priority: P3)

As a ranked player who does not yet have an established ELO, I want provisional rating rules to be applied automatically so my match outcome is processed fairly without breaking the experience for other players.

**Why this priority**: Provisional handling expands ranked participation to newer players while preserving fairness for mixed-experience matches.

**Independent Test**: Can be fully tested by finalizing a ranked match that includes at least one provisional participant and at least one established participant, then verifying that each player's stored rating is updated under the correct policy and labeled appropriately in post-match results.

**Acceptance Scenarios**:

1. **Given** a valid ranked result includes a participant without an established ELO, **When** rating processing runs, **Then** the system applies the configured provisional policy for that participant and the standard policy for established participants in the same match.
2. **Given** a provisional participant's match result has been processed successfully, **When** the player views the post-match rating outcome, **Then** the rating change is shown with provisional context rather than as a normal established-rating update.

### Edge Cases

- A ranked match result is submitted for rating processing more than once; the system must not apply duplicate ELO changes for the same finalized match.
- A match is initially treated as complete, then invalidated before persistence finishes; the system must return any already-applied rating writes to a non-final state so no participant remains with a finalized rating change while the match is under adjudication.
- One participant's rating write succeeds and another fails; the failed write must remain recoverable without recalculating or duplicating the already-applied successful update.
- A provisional participant and an established participant finish the same match; each player must receive the policy that matches their current rating status.
- A player tries to view post-match results while rating persistence is still pending; the system must communicate that the rating outcome is not yet final.
- A player requests post-match rating outcome before rating processing has started; the system must return a self-only non-final status instead of a missing or misleading finalized result.
- A participant's current rating state is unavailable at match-finalization time; the system must hold the entire match's ELO update in a non-final state until every participant's rating state is available.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST start ELO update processing only after a ranked match has one authoritative final outcome eligible for rating changes.
- **FR-002**: The system MUST retrieve the current rating state for every ranked participant included in the finalized match result before calculating rating deltas.
- **FR-003**: For participants with established ratings, the system MUST calculate expected outcomes and rating deltas using the configured standard competitive rating policy.
- **FR-004**: For participants whose rating state is provisional, the system MUST apply the configured provisional policy while still completing the same match's rating update for established participants.
- **FR-005**: The system MUST increase or decrease each eligible participant's persistent ELO according to the finalized match outcome and the applicable configured rating policy.
- **FR-006**: The system MUST persist each participant's updated ELO so later competitive contexts reflect the post-match value rather than the pre-match value.
- **FR-007**: After successful processing, the system MUST make the requesting player's own rating delta and updated ELO available in the post-match results experience.
- **FR-007a**: If the requesting participant retrieves a post-match rating outcome before processing has started or before a final outcome exists, the system MUST return a self-only non-final status that explains whether the match is pending processing, pending persistence recovery, under adjudication, or held for missing participant rating state.
- **FR-008**: If a ranked match result is invalidated or placed under adjudication before rating finalization completes, the system MUST withhold ELO changes for all affected participants until the adjudication outcome is resolved.
- **FR-008a**: If invalidation occurs after one or more rating writes have already been applied for that match, the system MUST reverse those already-applied persistent ELO changes and mark the related processing records as neutralized so the entire match returns to a non-final pending or adjudication state.
- **FR-009**: When ELO changes are withheld because of invalidation or adjudication, the system MUST show a player-visible pending or review status instead of a final rating delta.
- **FR-009a**: If adjudication later confirms that the same match result is valid for rating, the system MUST resume rating processing for that match and transition each participant from the non-final state to the correct finalized or retry-pending state without double-applying the result.
- **FR-010**: If persistence fails for one or more participants after valid rating deltas have been determined, the system MUST mark those rating updates as pending and keep them retryable until persistence succeeds or the match enters adjudication.
- **FR-010a**: Retryable persistence failure is the only non-final state that may automatically retry; adjudication holds and missing-rating-state holds MUST remain blocked until the underlying issue is explicitly resolved.
- **FR-011**: The system MUST prevent silent data loss by retaining enough match-linked rating-update state to complete or reconcile every pending post-match ELO change.
- **FR-012**: The system MUST ensure a finalized ranked match outcome is applied at most once to each participant's persistent ELO, even if processing is retried.
- **FR-013**: If a pending rating update later succeeds, the system MUST replace the pending status with the final rating delta and updated ELO for the requesting player without exposing another participant's rating outcome.
- **FR-014**: If any participant's rating state cannot be retrieved or validated at finalization time, the system MUST hold the entire match's ELO update in a non-final state rather than applying assumed or partial rating changes.
- **FR-015**: In this iteration, the system MUST scope each finalized rating update only to the two participants in that ranked match and MUST NOT change persistent ELO for unrelated players.
- **FR-016**: The system MUST record operational incidents for invalidated-result holds, missing-rating-state holds, failed persistence, and duplicate-update suppression without exposing secrets or altering player-visible outcomes incorrectly.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping match-outcome validation, rating calculation, persistence, and reconciliation in backend-owned services while limiting frontend responsibility to post-match status and rating presentation.
- **CR-002 (Data Boundaries)**: The feature MUST keep ELO ownership in SQLite-backed account/profile data; Neo4j ownership for NHL player graph validation remains unchanged and is used only indirectly through already-authoritative gameplay outcomes.
- **CR-003 (Security)**: The feature MUST require authenticated account-scoped ranked participation, allow `registered_user` access only to their own rating outcomes, keep `guest_user` ineligible for persistent rating updates, and avoid introducing new `admin` override flows in this iteration.
- **CR-004 (Real-Time Integrity)**: The feature MUST preserve server-authoritative gameplay by using only finalized authoritative match outcomes as the source of rating changes and by preventing client-visible post-match states from altering turn, timer, or result integrity.
- **CR-005 (Testing and CI)**: Automated coverage before merge MUST include valid-result rating updates, invalidated-result withholding, failed-persistence retry and pending behavior, provisional participant handling, and duplicate-application prevention.
- **CR-006 (Traceability)**: User stories and requirements MUST map to [UC-26](../../UCs/UC-26.md), [SC-26](../../SCs/SC-26.md), and [AT-26](../../ATs/AT-26.md).
- **CR-007 (Documentation)**: Player-facing post-match and competitive-rating guidance MUST explain finalized rating changes, provisional labeling, and pending or adjudication statuses introduced by this feature.

### Key Entities *(include if feature involves data)*

- **Ranked Match Rating Update** (`MatchRatingProcessingRequest` in design artifacts): The outcome-linked record of rating processing for one finalized ranked match, including eligibility state, per-player deltas, and completion or pending status.
- **Participant Rating State** (`ParticipantRatingState` in design artifacts): The current competitive-rating condition for one player at match finalization, such as established, provisional, pending retrieval issue, or adjudication hold.
- **Post-Match Rating Presentation** (`PostMatchRatingOutcome` in design artifacts): The player-visible result state showing the requesting player's finalized delta, updated ELO, provisional labeling, or pending/adjudication messaging.
- **Rating Reconciliation Item** (`RatingReconciliationItem` in design artifacts): A pending follow-up item representing a rating update that was calculated but not yet fully persisted.

### Traceability Matrix

| Item | Maps To |
|------|---------|
| User Story 1 | UC-26 Main Success Scenario; SC-26 Main Success Scenario Narrative; AT-26-01 |
| User Story 2 Scenario 1 | UC-26 Extension 1a; SC-26 Alternative Scenario 1a; AT-26-02 |
| User Story 2 Scenario 2-3 | UC-26 Extension 5a; SC-26 Alternative Scenario 5a; AT-26-03 |
| User Story 3 | UC-26 Extension 2a; SC-26 Alternative Scenario 2a; AT-26-04 |
| User Story 1 Scenario 2-3; Edge Cases 1, 6 | UC-26 goal of persisted fair outcome-driven rating changes plus supplementary continuity and duplicate-suppression validation defined during planning |

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|-------------|------------------------|-----------------------------------------------|
| FR-001 | User Story 1 Scenario 1; User Story 2 Scenario 1 | AT-26-01, AT-26-02 |
| FR-002 | User Story 1 Scenario 1; User Story 3 Scenario 1 | AT-26-01, AT-26-04 |
| FR-003 | User Story 1 Scenario 1-3 | AT-26-01 |
| FR-004 | User Story 3 Scenario 1-2 | AT-26-04 |
| FR-005 | User Story 1 Scenario 1-3; User Story 3 Scenario 1 | AT-26-01, AT-26-04 |
| FR-006 | User Story 1 Scenario 1-2 | AT-26-01 |
| FR-007 | User Story 1 Scenario 1; User Story 3 Scenario 2 | AT-26-01, AT-26-04 |
| FR-007a | Edge Case 6; Edge Case 7 | Pending-before-finalization outcome retrieval validation defined during planning |
| FR-008 | User Story 2 Scenario 1 | AT-26-02 |
| FR-008a | User Story 2 Scenario 1; Edge Case 2 | Mid-processing invalidation rollback validation defined during planning |
| FR-009 | User Story 2 Scenario 1 | AT-26-02 |
| FR-009a | User Story 2 Scenario 4 | Adjudication-resolution resume validation defined during planning |
| FR-010 | User Story 2 Scenario 2 | AT-26-03 |
| FR-010a | User Story 2 Scenario 2; Edge Case 6 | Non-final-state retry-boundary validation defined during planning |
| FR-011 | User Story 2 Scenario 2; Edge Case 3 | AT-26-03 plus reconciliation-completeness validation defined during planning |
| FR-012 | User Story 2 Scenario 3; Edge Case 1 | Duplicate-application validation defined during planning |
| FR-013 | User Story 2 Scenario 3 | Recovery-after-pending validation defined during planning |
| FR-014 | Edge Case 7 | Whole-match hold on rating-state-retrieval failure validation defined during planning |
| FR-015 | User Story 1 Scenario 1 | Match-participant scoping validation defined during planning |
| FR-016 | User Story 2 Scenario 1-3; Edge Case 1 | Operational-event validation defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 valid ranked match completions with established participants, 100% of eligible participants receive exactly one persisted ELO update tied to the finalized outcome, with at least 95% of post-match rating results visible within 5 seconds of match finalization.
- **SC-002**: In acceptance testing of at least 30 invalidated or adjudication-held ranked results, 100% withhold final ELO changes until review is resolved, 0% display a committed rating delta while the hold is active, and 0% leave only a subset of participants with finalized rating changes after mid-processing invalidation.
- **SC-003**: In acceptance testing of at least 30 persistence-failure scenarios affecting one or more participants, 100% surface a pending state for incomplete updates, 0% silently lose a calculated rating change, and 100% of recoverable failures can be completed later without duplicate application.
- **SC-004**: In acceptance testing of at least 30 matches involving at least one provisional participant, 100% apply the configured provisional policy to provisional players and the standard policy to established players in the same result-processing flow.
- **SC-005**: In acceptance testing of at least 30 repeated or retried processing attempts for the same finalized ranked result, 0% apply more than one ELO change per participant for that match.
- **SC-006**: In moderated review with at least 20 ranked players viewing post-match outcomes, at least 90% can correctly tell whether their rating change is finalized, pending, or under adjudication without facilitator help.
- **SC-007**: In acceptance testing of at least 20 scenarios where any participant's current rating state cannot be retrieved at finalization time, 100% hold ELO updates for the entire match, and 0% apply a final rating change to only a subset of participants before the missing rating state is resolved.
