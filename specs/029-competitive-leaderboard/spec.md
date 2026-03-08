# Feature Specification: View Competitive Leaderboard

**Feature Branch**: `029-competitive-leaderboard`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-29 View Competitive Leaderboard for the NHL connections-oriented multiplayer game."

## Definitions

- **Leaderboard entry**: The visible summary row for one ranked player in a selected leaderboard view.
- **Ranking policy**: The pre-defined ordering rules that determine leaderboard position, including rating order and any approved tie-breakers.
- **Leaderboard qualifier**: The specific region code or season identifier required to resolve a regional or seasonal leaderboard view; global views do not use a qualifier.
- **Leaderboard view**: A player-selectable ranking slice, such as global, regional, or seasonal standings.
- **Available leaderboard view**: A leaderboard view that the player can select from the current leaderboard screen, regardless of whether that view currently returns populated results or an empty state.
- **Qualified leaderboard**: A leaderboard view that contains at least one ranked player who meets the qualification rules for that view.
- **Recognized player identity**: A signed-in player account identity that the system can safely map to one leaderboard participant for personalized own-rank context.
- **Own-rank context**: The requesting player's visible standing information, shown either as an in-list highlight or as a separate rank summary when the player is outside the visible window.
- **Unranked status**: The player-visible state indicating that the requesting player does not currently qualify for the selected leaderboard.
- **Temporary leaderboard-unavailable state**: A player-visible failure state shown when the latest leaderboard retrieval attempt does not produce current ranking data.
- **Current leaderboard data**: The latest successful result for the selected leaderboard view; stale results from an earlier request do not count as current for the active view.

## Assumptions

- This feature covers viewing competitive leaderboard standings, not recalculating ratings or changing the underlying ranking policy.
- The product already has approved ranking rules, tie-breakers, and moderation rules that determine which results are eligible to appear on the leaderboard.
- This feature consumes the approved ranking policy and moderation outputs as upstream inputs and does not redefine, recalculate, or override them.
- Global, regional, and seasonal leaderboard views already exist as business concepts; this feature defines how players view and switch among them.
- Registered users and guests may view leaderboard standings wherever the leaderboard screen is available, but personalized own-rank context requires a signed-in recognized player identity.
- A player may fall outside the currently visible leaderboard window even when they are ranked; in that case, their standing is shown separately rather than forcing the list to jump to their row.
- If a leaderboard view has no qualified entries, the player should remain able to return to another populated view without losing access to the leaderboard experience.
- `admin` uses the same player-facing, read-only leaderboard surface in this feature and does not receive broader ranking visibility or moderation-only data.
- Administrative ranking corrections, anti-cheat reviews, and appeals are out of scope for UC-29.

## Dependencies

- Current ranked standings must be available for the selected leaderboard view before the leaderboard can be shown.
- The requesting player's current leaderboard eligibility and standing must be identifiable when personalized rank context is shown.
- Qualification rules for global, regional, and seasonal views must already exist and be applied consistently before entries are presented.
- Regional and seasonal views must have a valid region code or season identifier available as a leaderboard qualifier; global views must not require a qualifier.
- The product must provide a retry path when leaderboard retrieval temporarily fails.
- The leaderboard screen must support switching between available views without confusing the active selection or showing outdated results as current.
- The leaderboard, empty-state, and temporary-error wording must be available through canonical text keys so accessibility and localization reviews can verify consistent meaning across states.

## Clarifications

### Session 2026-03-08

- Q: Which summary stats should each visible leaderboard entry show? → A: Rank, player name, ELO, and win-loss record.
- Q: When leaderboard retrieval fails, what retry behavior should the player get? → A: Both automatic and manual retry.
- Q: Which user roles can view leaderboard content versus personalized own-rank context? → A: Registered users and guests can view leaderboard content; only signed-in players get own-rank context.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare Top Competitive Standings (Priority: P1)

As a player, I want to open the competitive leaderboard and see the highest-ranked players in the selected view so I can understand who is leading and how the standings are ordered.

**Why this priority**: The core value of UC-29 is giving players a trustworthy leaderboard they can use to compare competitive standing. Without this view, the feature does not exist in a meaningful form.

**Independent Test**: Can be fully tested by opening the leaderboard in a populated view and confirming that entries appear in the approved ranking order with the expected summary details.

**Acceptance Scenarios**:

1. **Given** a player opens a leaderboard view that contains qualified entries, **When** current leaderboard data is retrieved successfully, **Then** the system shows the entries in the approved ranking order with each visible row showing rank, player name, current ELO, and win-loss record.
2. **Given** the player is viewing a populated leaderboard, **When** the player switches to another available leaderboard view, **Then** the system replaces the list with the current standings for the newly selected view and clearly reflects that active selection.
3. **Given** the player selects a regional or seasonal leaderboard view, **When** that view is requested, **Then** the request uses the corresponding region code or season identifier and does not reuse a stale qualifier from another view.

---

### User Story 2 - See My Own Standing In Context (Priority: P2)

As a ranked player, I want the leaderboard to show where I stand relative to others so I can quickly tell whether I am climbing, unranked, or outside the currently visible leaderboard window.

**Why this priority**: Personalized standing is secondary to showing the leaderboard itself, but it is the main reason many players open a competitive board in the first place.

**Independent Test**: Can be fully tested by opening the leaderboard as a ranked player whose standing is either visible in the current list or outside the current window and verifying that the correct own-rank context is shown.

**Acceptance Scenarios**:

1. **Given** a ranked player opens a populated leaderboard and their standing appears within the visible entries, **When** the leaderboard loads, **Then** the system highlights that player's entry without altering the approved order of the list.
2. **Given** a ranked player opens a populated leaderboard and their standing is outside the visible entries, **When** the leaderboard loads, **Then** the system shows the player's rank separately from the visible list so the player can still understand their relative standing.
3. **Given** a player opens a leaderboard view for which they do not qualify, **When** the leaderboard loads, **Then** the system clearly indicates that the player is currently unranked for that view and does not display an invented or misleading rank.

---

### User Story 3 - Recover From Empty Or Failed Leaderboard Views (Priority: P3)

As a player, I want clear feedback when leaderboard data cannot be shown or when a selected filter has no entries so I can retry or return to a useful view without confusion.

**Why this priority**: Failure and empty-state handling protect trust in the leaderboard and prevent players from mistaking missing data for current standings.

**Independent Test**: Can be fully tested by simulating a temporary leaderboard retrieval failure and by selecting a valid leaderboard view with no qualified entries.

**Acceptance Scenarios**:

1. **Given** a player opens the leaderboard and current data cannot be retrieved, **When** the retrieval attempt fails, **Then** the system shows a temporary error, offers both automatic and manual retry, and avoids presenting stale leaderboard data as if it were current.
2. **Given** a player selects a valid leaderboard view that currently has no qualified entries, **When** the empty result is returned, **Then** the system shows an explicit empty-state message for that view and keeps other available leaderboard views accessible.
3. **Given** a player sees a temporary leaderboard-unavailable state, **When** a later retry succeeds, **Then** the system replaces the failure state with current leaderboard data for the active view.

### Edge Cases

- What happens when multiple visible leaderboard entries are tied on the primary ranking metric? The system must present them in the approved ranking-policy order and keep that order stable for the same data set.
- What happens when the player changes views while an earlier leaderboard request is still unresolved? The system must show results only for the most recently selected view.
- How does the system handle a player identity that is unavailable for personalization? The leaderboard may still display public standings to registered users and guests, but it must omit own-rank highlighting rather than attach it to the wrong entry.
- How does the system handle a leaderboard retrieval failure after a previously populated view was shown? The system must clearly indicate the temporary failure and must not imply that the older standings are still current for the active request.
- What happens when a seasonal or regional leaderboard exists but the player does not qualify for it? The system must show the view itself when populated, while separately indicating that the requesting player is unranked for that view.
- What happens when the player repeatedly retries during a continuing outage? The system must keep the interface usable and present a consistent temporary-unavailable state until fresh data is available.
- What happens when an automatic retry occurs while the player also triggers a manual retry? The system must keep one consistent active result state and must not show conflicting failure or recovery messages.
- What happens when an `admin` opens the leaderboard? The system must show the same read-only player-facing leaderboard surface and fields that other viewers receive unless a separate administrative feature explicitly adds broader access.
- What happens to accessible messaging when the leaderboard changes between loaded, empty, and temporary-unavailable states? The system must preserve canonical wording meaning across those states so accessibility and localization reviews do not depend on implementation guesswork.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow a player to open the competitive leaderboard and request current standings for an available leaderboard view.
- **FR-001a**: The system MUST present leaderboard entries in the approved ranking-policy order for the selected view and MUST treat that policy as an upstream input rather than redefining it in this feature.
- **FR-001b**: The system MUST show rank, player name, current ELO, and win-loss record for each visible leaderboard entry.
- **FR-002**: The system MUST allow the player to switch among available leaderboard views, including global, regional, and seasonal standings when those views are available.
- **FR-002a**: The system MUST clearly indicate which leaderboard view is currently active.
- **FR-002b**: The system MUST ensure that only the latest selected leaderboard view is presented as current when multiple view requests overlap.
- **FR-002c**: The system MUST require a valid region code for regional views and a valid season identifier for seasonal views, and MUST omit qualifiers for global views.
- **FR-003**: The system MUST show own-rank context only for a signed-in recognized player whenever that context is available for the selected leaderboard view.
- **FR-003a**: The system MUST highlight the requesting player's entry when that entry appears within the visible leaderboard results.
- **FR-003b**: The system MUST show the requesting player's standing separately when the player is ranked for the selected view but outside the current visible leaderboard window.
- **FR-003c**: The system MUST show an explicit unranked status when the requesting player does not qualify for the selected leaderboard view.
- **FR-004**: The system MUST avoid presenting stale leaderboard results as current for the active view.
- **FR-004a**: The system MUST replace any temporary leaderboard-unavailable state with current leaderboard data when a retry for the active view succeeds.
- **FR-005**: The system MUST show a temporary leaderboard-unavailable state when current leaderboard data cannot be retrieved.
- **FR-005a**: The temporary leaderboard-unavailable state MUST include both automatic retry and a manual retry action, with the first automatic retry scheduled within 5 seconds of the temporary failure while manual retry remains available until the view recovers or the player leaves the leaderboard screen.
- **FR-005b**: The temporary leaderboard-unavailable state MUST not falsely imply that the failure-free leaderboard data is still current for the active request.
- **FR-005c**: The system MUST keep retry behavior consistent when automatic and manual retry attempts overlap so the player sees only one current outcome for the active view.
- **FR-006**: The system MUST show an explicit empty-state message when a selected leaderboard view contains no qualified entries.
- **FR-006a**: When a selected leaderboard view is empty, the system MUST keep other available leaderboard views accessible from the same leaderboard screen so the player can recover without leaving the feature surface.
- **FR-007**: The system MUST keep leaderboard ordering stable for a given successful result so the same data does not visibly reorder during one view session without a new result.
- **FR-008**: The system MUST present leaderboard data in a way that preserves trust in competitive standings by matching the approved ranking policy and the player's current qualification state.
- **FR-008a**: The system MUST use canonical player-visible wording for loaded, empty, and temporary-unavailable leaderboard states so accessibility and localization reviews can verify consistent meaning across those states.
- **FR-009**: The system MUST define leaderboard access as read-only for `registered_user` and `guest_user` where the leaderboard screen is available.
- **FR-009a**: The system MUST require a signed-in recognized player identity before showing personalized own-rank context.
- **FR-009b**: `admin` access for this feature MUST be limited to the same player-facing, read-only leaderboard outputs unless a separate administrative feature explicitly expands that scope.
- **FR-010**: The system MUST preserve traceability from this specification's user stories and requirements to UC-29, SC-29, and AT-29.
- **FR-011**: The system MUST record reviewable operational events for temporary retrieval failures, stale-result suppression, and unavailable own-rank context without exposing secrets or hidden moderation details.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries and identify affected paths.
- **CR-002 (Data Boundaries)**: Feature MUST declare data ownership split between SQLite (identity/social/leaderboards) and Neo4j (NHL graph + validation logic).
- **CR-003 (Security)**: Feature MUST define authentication requirements, RBAC role access (`admin`, `registered_user`, `guest_user`), and secret handling.
- **CR-004 (Real-Time Integrity)**: Multiplayer behavior MUST define server-authoritative turn/timer/validation rules plus disconnect/resync handling; this feature has no new live-match state changes and MUST NOT alter existing authoritative gameplay behavior.
- **CR-005 (Testing and CI)**: Feature MUST define required automated tests (integration and contract when interfaces change) and CI merge criteria.
- **CR-006 (Traceability)**: Feature MUST map user stories to `UCs/`, `SCs/`, and acceptance tests in `ATs/`.
- **CR-007 (Documentation)**: Feature MUST identify updates for file headers, function-level docs, and Storybook for changed frontend components.

### Key Entities *(include if feature involves data)*

- **Leaderboard View**: A selectable competitive standings slice defined by scope, qualifier rules, qualification rules, and the currently displayed ordered entries.
- **Leaderboard Entry**: A ranked player's visible standing record within a leaderboard view, including rank position, player name, current ELO, and win-loss record.
- **Own-Rank Context**: The requesting player's personalized standing result for the active leaderboard view, represented as highlighted entry, separate rank summary, or explicit unranked status.
- **Leaderboard Retrieval Outcome**: The current result state for the active leaderboard request, represented as populated results, empty results, or temporary unavailable.
- **Operational Event**: A reviewable record of temporary retrieval failure, stale-result suppression, or unavailable personalized context that supports diagnostics without changing player-visible rankings.

## Traceability Matrix

| Item | Maps To |
|------|---------|
| User Story 1 | UC-29 Main Success Scenario; SC-29 Main Success Scenario Narrative; AT-29-01 |
| User Story 2 | UC-29 Extension 4a; SC-29 Alternative Scenario 4a; AT-29-03 |
| User Story 3 Scenario 1 and 3 | UC-29 Extension 2a; SC-29 Alternative Scenario 2a; AT-29-02 |
| User Story 3 Scenario 2 | UC-29 Extension 5a; SC-29 Alternative Scenario 5a; AT-29-04 |
| Edge Cases 1-8 | Supplementary ordering stability, overlapping-request, identity, stale-data, qualification, retry-resilience, and accessibility wording validation defined during planning |

All normative requirements in this specification use stable `FR-*` and `CR-*` identifiers. Any new normative requirement added in later revisions MUST be assigned a new stable ID and added to the requirement traceability table below before review approval.

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|-------------|------------------------|-----------------------------------------------|
| FR-001 | User Story 1 Scenario 1 | AT-29-01 |
| FR-001a | User Story 1 Scenario 1; Edge Case 1 | AT-29-01 plus tie-order validation defined during planning |
| FR-001b | User Story 1 Scenario 1 | AT-29-01 |
| FR-002 | User Story 1 Scenario 2; User Story 3 Scenario 2 | AT-29-01, AT-29-04 |
| FR-002a | User Story 1 Scenario 2 | View-selection clarity validation defined during planning |
| FR-002b | Edge Case 2 | Overlapping-request validation defined during planning |
| FR-002c | User Story 1 Scenario 3 | Leaderboard-qualifier validation defined during planning |
| FR-003 | User Story 2 Scenario 1-3 | AT-29-03 plus in-list and separate-rank validation defined during planning |
| FR-003a | User Story 2 Scenario 1 | AT-29-01 |
| FR-003b | User Story 2 Scenario 2 | AT-29-03 |
| FR-003c | User Story 2 Scenario 3; Edge Case 5 | AT-29-03 |
| FR-004 | User Story 3 Scenario 1 and 3; Edge Case 2 and 4 | AT-29-02 plus stale-data suppression validation defined during planning |
| FR-004a | User Story 3 Scenario 3 | AT-29-02 plus successful-retry recovery validation defined during planning |
| FR-005 | User Story 3 Scenario 1 | AT-29-02 |
| FR-005a | User Story 3 Scenario 1 and 3 | AT-29-02 |
| FR-005b | User Story 3 Scenario 1; Edge Case 4 and 6 | AT-29-02 plus repeated-failure messaging validation defined during planning |
| FR-005c | User Story 3 Scenario 1 and 3; Edge Case 7 | Retry-overlap consistency validation defined during planning |
| FR-006 | User Story 3 Scenario 2 | AT-29-04 |
| FR-006a | User Story 3 Scenario 2 | AT-29-04 |
| FR-007 | Edge Case 1 | Ordering-stability validation defined during planning |
| FR-008 | User Story 1 Scenario 1; User Story 2 Scenario 1-3; Edge Case 5 | AT-29-01, AT-29-03 |
| FR-008a | Edge Case 8 | Accessibility and localization wording validation defined during planning |
| FR-009 | User Story 1 Scenario 1; Edge Case 3 | Public leaderboard access validation defined during planning |
| FR-009a | User Story 2 Scenario 1-3; Edge Case 3 | Personalized-own-rank access validation defined during planning |
| FR-009b | User Story 1 Scenario 1; Edge Case 8 | Administrative-scope validation defined during planning |
| FR-010 | User Story 1-3 | Spec review validation against UC-29, SC-29, and AT-29 |
| FR-011 | User Story 3 Scenario 1 and 3; Edge Case 4 and 7 | Operational-event validation defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 leaderboard loads for populated views, 100% show entries in the approved ranking order for the active view with rank, player name, current ELO, and win-loss record visible for each displayed row, and at least 95% show visible leaderboard content within 3 seconds of the player opening or switching to that view.
- **SC-002**: In acceptance testing of at least 40 leaderboard loads for signed-in ranked players whose standings are known, 100% show correct own-rank context for the active view, and 0% display an incorrect highlighted row or invented rank.
- **SC-003**: In acceptance testing of at least 30 leaderboard loads where the requesting player is unranked or outside the visible results window, 100% show either explicit unranked status or a separate rank summary, and 0% show an in-list highlight for a player who is not visible in the current entries.
- **SC-004**: In acceptance testing of at least 30 temporary leaderboard retrieval failures, 100% show a temporary error state with both automatic and manual retry available, and 0% present stale leaderboard data as the current result for the active request.
- **SC-004a**: In acceptance testing of at least 30 temporary leaderboard retrieval failures, 100% schedule the first automatic retry within 5 seconds of the failed result while keeping manual retry available until the active view recovers or the player leaves the leaderboard screen.
- **SC-005**: In acceptance testing of at least 20 valid leaderboard views with no qualified entries, 100% show an explicit empty-state message, and 100% keep at least one other available leaderboard view accessible from the same screen.
- **SC-006**: In moderated review with at least 20 players, at least 90% can correctly identify who is leading, which leaderboard view they are currently viewing, and whether their own status is highlighted, separately ranked, or unranked without facilitator help.
- **SC-007**: In accessibility and localization review of all player-visible leaderboard states, 100% of loaded, empty, and temporary-unavailable messages use canonical wording keys with no contradictory meaning across those states.
