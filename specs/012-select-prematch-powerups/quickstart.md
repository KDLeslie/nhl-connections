# Quickstart: Select Powerups Before a Match (UC-12)

## Objective

Verify that upcoming-match participants can view pre-match powerup options, save or intentionally clear a match-scoped loadout, replace earlier confirmed loadouts before setup closes, recover from transient save failures, and enter the match with the correct authoritative starting powerup state.

## Preconditions

- An upcoming multiplayer match exists with an active participant session (`guest_user` and/or `registered_user`).
- The participant is inside the pre-match setup window.
- Test data includes:
  - at least one `available` powerup option
  - at least one `unavailable_for_mode` powerup option
  - a configured selection limit `N`
- Test harness can simulate:
  - a transient save failure
  - confirmation-time eligibility change between initial display and final confirmation
  - setup-window closure before save completion
- Match-start flow can expose the participant's assigned starting powerup state.

## Validation Flow

### 1) Verify pre-match powerup state display
1. Open the pre-match powerup selection view for an upcoming match.

Expected:
- Selection limit is displayed.
- Current confirmed loadout is visible if one already exists.
- Powerup options include descriptions and availability state.

### 2) Verify mode-ineligible option visibility (clarification)
1. Inspect a powerup that is not allowed in the current mode.

Expected:
- The powerup remains visible in the list.
- The powerup is marked unavailable.
- Normal selection of that powerup is blocked.

### 3) Verify valid non-empty loadout save (AT-12-01)
1. Select one or more available powerups within the limit.
2. Confirm the loadout.

Expected:
- Validation succeeds.
- Save confirmation is shown.
- The confirmed loadout is stored for the upcoming match.

### 4) Verify intentional empty loadout save (clarification)
1. Deselect all powerups.
2. Confirm the loadout.

Expected:
- Empty loadout is accepted as a valid confirmed choice.
- The confirmed loadout is flagged as intentionally empty, not failed.

### 5) Verify replacement semantics before setup closes (clarification)
1. Confirm an initial valid loadout.
2. Reopen powerup selection while the setup window is still open.
3. Confirm a different valid loadout.

Expected:
- The second save succeeds.
- The latest confirmed loadout replaces the earlier one.
- Only the latest confirmed loadout remains eligible for match start.

### 6) Verify over-selection blocking (AT-12-02)
1. Select `N` valid powerups.
2. Attempt to select one additional powerup.

Expected:
- The extra selection is blocked immediately.
- A clear limit warning is shown.
- The selected count remains `N`.

### 7) Verify confirmation-time invalidation after eligibility change (FR-012 + edge case)
1. Display a powerup as selectable.
2. Change the test condition so the same powerup becomes ineligible before confirmation.
3. Confirm the loadout.

Expected:
- Confirmation-time validation detects the new ineligible state.
- Save is rejected without confirming the candidate loadout.
- The affected powerup is identified for revision.

### 8) Verify transient save failure recovery (AT-12-04 + clarification)
1. Confirm a valid loadout while simulating a transient persistence failure.
2. Allow the first automatic retry to occur.
3. If automatic retry still fails, trigger manual retry while the setup window remains open.

Expected:
- The system performs exactly one automatic retry.
- If automatic retry fails, manual retry guidance is shown.
- No unsaved or partial loadout is treated as confirmed.

### 9) Verify prior confirmed loadout preservation on failed replacement save (clarification)
1. Confirm a valid loadout.
2. Attempt to save a replacement loadout while simulating a transient save failure that remains unresolved.

Expected:
- The replacement candidate is not confirmed.
- The earlier confirmed loadout remains the active match-start candidate.
- Player-visible state does not imply the failed replacement was applied.

### 10) Verify no-confirmed-loadout default at match start (clarification)
1. Enter the setup window and do not confirm any loadout.
2. Let the match proceed to start.

Expected:
- The participant enters the match with no powerups assigned.
- This outcome is distinct from an intentionally empty confirmed loadout in pre-match state history.

### 11) Verify setup-window close boundary
1. Begin a save or manual retry near the end of the setup window.
2. Transition the participant into locked match-start preparation before the save resolves.

Expected:
- No new save or retry is accepted after the setup window locks.
- The unresolved candidate loadout does not become active.
- Match-start assignment uses the latest previously confirmed loadout, or no powerups if none was ever confirmed.

## Traceability

- UC: `UCs/UC-12.md`
- SC: `SCs/SC-12.md`
- AT: `ATs/AT-12.md`
- Spec: `specs/012-select-prematch-powerups/spec.md`
- Plan: `specs/012-select-prematch-powerups/plan.md`
- Research: `specs/012-select-prematch-powerups/research.md`
- Data model: `specs/012-select-prematch-powerups/data-model.md`
- Contract: `specs/012-select-prematch-powerups/contracts/prematch-powerup-loadout-api.md`

## Implementation Follow-Up Notes

- Automated acceptance coverage for AT-12 is implemented in `backend/tests/acceptance/prematch-powerups.at-12.acceptance.test.js`.
- Automated contract coverage for US1-US3 is implemented in:
  - `backend/tests/contract/prematchPowerupLoadout.us1.contract.test.js`
  - `backend/tests/contract/prematchPowerupLoadout.us2.contract.test.js`
  - `backend/tests/contract/prematchPowerupLoadout.us3.contract.test.js`
- Automated backend integration coverage for US1-US3 and latency evidence is implemented in:
  - `backend/tests/integration/prematchPowerupLoadout.us1.integration.test.js`
  - `backend/tests/integration/prematchPowerupLoadout.us2.integration.test.js`
  - `backend/tests/integration/prematchPowerupLoadout.us3.integration.test.js`
  - `backend/tests/integration/prematchPowerupLoadout.performance.integration.test.js`
- Automated frontend selection, warning, retry, and lock-state coverage is implemented in:
  - `frontend/src/components/lobby/PowerupOptionCard/PowerupOptionCard.test.tsx`
  - `frontend/src/components/lobby/PowerupLoadoutPicker/PowerupLoadoutPicker.test.tsx`
  - `frontend/src/components/lobby/LoadoutSaveStatusBanner/LoadoutSaveStatusBanner.test.tsx`
  - `frontend/src/services/prematchPowerupLoadoutService.test.ts`

## Moderated Usability Review Steps

1. Recruit at least 20 participants split across `guest_user` and `registered_user`.
2. Run each participant through both lobby and matchmaking entry points.
3. Ask participants to complete:
   - valid save flow
   - over-limit correction flow
   - mode-ineligible correction flow
   - retry-required flow
4. Record first-attempt completion rate, confusion points, and keyboard-only feedback comprehension.
5. Capture evidence artifacts:
   - session recordings (or structured observer notes)
   - completion timing sheet
   - issue log mapped to FR-002c, FR-005, FR-006, FR-009, and FR-013a

## Player-Facing Guidance Checklist

- Selection limit feedback explicitly states the configured limit and that extra choices are not added.
- Mode-ineligible powerups remain visible with text explanation and blocked new selection.
- Setup-window lock messaging states when edits/retries are no longer accepted.
- Replacement-save messaging states that the latest confirmed loadout is the active saved choice.
- Save-failure messaging states whether an earlier confirmed loadout remains current or no loadout is currently saved.
