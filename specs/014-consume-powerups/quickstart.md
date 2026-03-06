# Quickstart: Consume Powerups on Use (UC-14)

## Objective

Verify that an active match participant consumes exactly one remaining use after a successful powerup activation, does not lose inventory when the use is rejected or fails apply-time validation, and receives a final rollback outcome if post-application finalization fails.

## Preconditions

- An active multiplayer match exists with at least two participants.
- Test sessions cover both `guest_user` and `registered_user` participant roles.
- The activating participant has:
  - at least one powerup with `remainingUses >= 1`
  - one powerup state with `remainingUses = 0` for exhausted rejection testing
  - a valid match state where apply-time validation can be forced to fail
- The test environment can simulate:
  - a successful activation/finalization
  - a post-application finalization failure that triggers rollback
  - duplicate response delivery or client retry for an already accepted semantic use
- Live match updates and inventory snapshots can be observed from affected participants.

## Validation Flow

### 1) Verify successful powerup consumption (AT-14-01)
1. Open the live match powerup UI for the active participant.
2. Confirm the selected powerup shows at least one remaining use.
3. Activate the powerup under valid match conditions.

Expected:
- The powerup effect is applied to authoritative match state.
- Remaining count decreases by exactly one.
- A reviewable consumption event is recorded in match history.
- The requesting player receives a consumed outcome message with the resulting remaining count.
- Affected participants see the updated remaining count in match state.

### 2) Verify zero-remaining-use edge case on success
1. Set a usable powerup to exactly one remaining use.
2. Activate the powerup successfully.

Expected:
- The powerup effect is applied.
- Remaining count becomes zero.
- The requesting player receives a consumed outcome message that makes the zero count explicit.
- The UI reflects that the powerup is now exhausted.

### 3) Verify exhausted-powerup rejection (AT-14-02)
1. Attempt to activate a selected powerup with zero remaining uses.

Expected:
- Activation is rejected.
- The participant is told that the powerup is exhausted.
- The rejection message states that no use was consumed and that the remaining count shown is unchanged.
- No effect is applied.
- Remaining count stays unchanged.

### 4) Verify apply-time validation rejection (AT-14-04)
1. Attempt to activate a powerup with remaining inventory.
2. Force final apply-time validation to fail before the effect is accepted.

Expected:
- No effect is applied.
- Inventory is not decremented.
- The rejection message states that the effect was not accepted and that no use was consumed.
- The participant receives an error response.

### 5) Verify rollback recovery after post-application finalization failure (AT-14-03 + clarification)
1. Trigger a valid powerup activation.
2. Allow the system to apply the effect tentatively.
3. Simulate a failure before consumption finalization completes.

Expected:
- The system rolls back the tentative effect.
- Remaining count stays unchanged.
- The incident is recorded and an operator-visible alert is generated.
- Participants receive the final rollback outcome rather than an unresolved intermediate state, including messaging that rollback is the authoritative final result for that use.

### 6) Verify duplicate-delivery / retry protection (clarification)
1. Complete one successful activation for a powerup.
2. Replay the same finalized response or retry the same semantic use through the client/test harness.

Expected:
- The original authoritative outcome is reused.
- Remaining count is not decremented a second time.
- Participant-visible inventory remains consistent with the first finalization result.
- This exact-once safeguard supplements AT-14-01 by validating FR-011 against duplicate delivery and retry conditions.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-14.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-14.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-14.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/014-consume-powerups/contracts/powerup-consumption-finalization-api.md`
