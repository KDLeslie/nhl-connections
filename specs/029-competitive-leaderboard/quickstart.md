# Quickstart: View Competitive Leaderboard (UC-29)

## Objective

Verify that players can load a competitive leaderboard, see ordered entries with rank, player name, ELO, and win-loss record, switch among available views, receive signed-in own-rank context when applicable, recover from temporary failures with both automatic and manual retry, and handle empty filters without losing access to other leaderboard views.

## Preconditions

- A populated global competitive leaderboard exists.
- At least one additional populated leaderboard view exists (`regional` or `seasonal`).
- At least one valid leaderboard view exists with zero qualified entries.
- One signed-in ranked player has a visible leaderboard row in one view.
- One signed-in ranked player has a valid rank outside the visible rows in one view.
- One signed-in player is unranked for at least one leaderboard view.
- The environment can simulate:
  - temporary leaderboard retrieval outage
  - overlapping filter changes or retry requests

## Validation Flow

### 1) Verify populated leaderboard load and visible row content (AT-29-01 + clarification)
1. Open the competitive leaderboard on a populated view.

Expected:
- The system loads the active leaderboard view successfully.
- Each visible row shows rank, player name, current ELO, and win-loss record.
- Returned rows follow the approved ranking policy order.

### 2) Verify own-rank highlight when the signed-in player is visible (AT-29-01)
1. Open a populated leaderboard view where the signed-in requesting player's row is visible.

Expected:
- The requesting player's row is highlighted.
- The row remains in its ranking-policy order position.
- No other row is marked as the requesting player.

### 3) Verify separate own-rank summary or unranked status (AT-29-03)
1. Open a leaderboard view where the signed-in requesting player is ranked but outside the visible rows.
2. Open a leaderboard view where the same or another signed-in player is unranked.

Expected:
- Outside-window case: the player sees a separate rank summary.
- Unranked case: the player sees explicit unranked status.
- No invisible row is falsely highlighted in the list.

### 4) Verify guest or unsigned viewer behavior (clarification)
1. Open the leaderboard as a guest or otherwise non-personalized viewer.

Expected:
- The leaderboard content is visible.
- No personalized own-rank highlight or separate-rank summary is shown.
- The visible ordering and row fields remain unchanged.

### 5) Verify filter switching across populated views (AT-29-01)
1. Open one populated leaderboard view.
2. Switch to another populated view such as regional or seasonal.

Expected:
- The active selection updates.
- The list is replaced with the newly selected view's current data.
- Regional and seasonal requests use the correct qualifier for the selected view.
- No stale rows from the earlier view remain visible as current.

### 6) Verify temporary-unavailable handling and retry behavior (AT-29-02 + clarification)
1. Open the leaderboard while simulating a temporary retrieval outage.

Expected:
- The leaderboard shows a temporary error state.
- Both automatic retry and manual retry are available.
- The first automatic retry is scheduled within 5 seconds of the temporary failure.
- No stale leaderboard rows are presented as the current result.

### 6a) Verify successful recovery after temporary failure
1. Restore leaderboard retrieval availability after the temporary failure.
2. Wait for automatic retry or trigger manual retry.

Expected:
- The temporary error state is replaced by the correct current leaderboard view.
- The active view, row ordering, and own-rank context all match the latest request.
- The player sees only one current result outcome after recovery.
- Canonical message wording remains consistent between the temporary-unavailable and recovered states.

### 7) Verify empty-state recovery (AT-29-04)
1. Switch to a valid leaderboard view with zero qualified entries.

Expected:
- The system shows an explicit empty-state message.
- The current empty view remains identifiable.
- Another available leaderboard view remains accessible without leaving the screen.
- Canonical empty-state wording remains accessibility-safe and localization-safe.

### 8) Verify overlapping-request consistency (spec edge cases)
1. Trigger a view switch while the earlier leaderboard request is still unresolved.
2. Trigger manual retry while an automatic retry is also pending.

Expected:
- Only the latest selected view is treated as current.
- The player sees one consistent active result state.
- No conflicting failure and success states are shown for the same surface.

### 9) Run automated validation and traceability checks
1. Execute the project checks:
   - `npm test`
   - `npm run lint`
2. Confirm coverage against:
   - `AT-29-01` populated leaderboard load and filter switching
   - `AT-29-02` temporary retrieval failure handling
   - `AT-29-03` unranked or off-page own-rank behavior
   - `AT-29-04` empty-filter handling
  - contract tests for summary-stat visibility, signed-in own-rank gating, stale-result suppression, retry timing semantics, qualifier handling, and canonical state wording

Expected:
- Automated checks pass.
- Traceability remains consistent across UC-29, SC-29, AT-29, the spec, and this plan.

### 10) Verify UC-29 implementation suites directly
1. Execute focused backend leaderboard suites:
  - `node --test --test-concurrency=1 tests/contract/leaderboards/*.test.js tests/integration/leaderboards/*.test.js`
2. Execute focused frontend leaderboard suites:
  - `npm run test -w frontend -- src/services/competitiveLeaderboardApi.test.ts src/state/competitiveLeaderboardState.test.ts src/components/leaderboard/LeaderboardEntryRow/LeaderboardEntryRow.test.tsx src/components/leaderboard/LeaderboardFilterTabs/LeaderboardFilterTabs.test.tsx src/components/leaderboard/OwnRankSummary/OwnRankSummary.test.tsx src/components/leaderboard/LeaderboardStatusNotice/LeaderboardStatusNotice.test.tsx src/components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard.test.tsx src/pages/CompetitiveLeaderboardPage.test.tsx`

Expected:
- Backend contracts and integrations validate populated, own-rank, temporary-unavailable, empty-state, stale-suppression, and RBAC failure paths.
- Frontend tests validate API-client mapping, stale-safe state transitions, component rendering, retry/fallback behavior, and page integration.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-29.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-29.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-29.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/contracts/competitive-leaderboard-api.md`
