# Quickstart: Use Powerups During a Match (UC-13)

## Objective

Verify that an active match participant can select and activate a valid in-match powerup, receive clear rejection feedback for invalid attempts, and reconnect to the latest authoritative state if disconnected during powerup update delivery.

## Preconditions

- An active multiplayer match exists with at least two participants.
- Test sessions cover both `guest_user` and `registered_user` participant roles.
- The activating participant has an in-match powerup set that includes:
  - at least one usable untargeted powerup
  - at least one targeted powerup
  - at least one exhausted or otherwise non-usable powerup condition for rejection testing
- Match state can simulate:
  - a valid activation timing window
  - an invalid timing window
  - an invalid target
  - a temporary disconnect for one affected client
  - nearly simultaneous conflicting activation requests
- Live match updates can be observed from all connected participants.

## Validation Flow

### 1) Verify current in-match powerup options
1. Open the live match powerup UI for the active participant.

Expected:
- Only the participant’s current in-match powerups are listed.
- Remaining uses and current availability state are visible.
- It is visible which powerups require a target before submission.
- It is visible which powerups rely on canonical NHL relationship validation.
- A powerup with no custom override reflects the player-turn timing rule.

### 2) Verify successful valid activation (AT-13-01)
1. Select a usable powerup from the participant’s current in-match set.
2. Activate it during a valid timing window with a valid target if required.

Expected:
- Activation is accepted.
- The powerup effect is applied to authoritative match state.
- Exactly one newer authoritative state version is produced for the accepted activation.
- Connected affected participants receive the updated state without refresh.
- Gameplay continues from the new state.

### 3) Verify exhausted-powerup rejection (AT-13-02)
1. Attempt to activate a selected powerup with zero remaining uses.

Expected:
- Activation is rejected.
- The participant is told that no uses remain.
- Match state does not change.

### 4) Verify timing-window rejection (AT-13-03 + clarification)
1. Attempt to activate a powerup outside its allowed timing window.
2. Repeat with a powerup that uses the default timing rule while it is not the participant’s active turn or after timer expiry.

Expected:
- Activation is rejected as timing-blocked.
- The participant receives timing guidance.
- Match state does not change.

### 5) Verify invalid-target rejection and retry (AT-13-04)
1. Attempt to activate a targeted powerup with an invalid target.
2. Submit a corrected target while the match still permits activation.

Expected:
- The first request is rejected with target-specific feedback.
- The participant can retry with a corrected target.
- A corrected valid retry can succeed without requiring page reload or match restart.

### 6) Verify reconnect resynchronization (AT-13-05 + clarification)
1. Temporarily disconnect one affected client.
2. Have another participant activate a valid powerup.
3. Reconnect the disconnected client and request resynchronization.

Expected:
- Connected participants continue from the accepted authoritative state.
- The reconnecting client receives the latest authoritative snapshot only.
- No replay of missed powerup events is required for the reconnecting client to resume play correctly.

### 7) Verify conflict resolution (clarification)
1. Submit two conflicting activation requests nearly simultaneously.

Expected:
- The first valid server-received request wins.
- The later conflicting request is rejected.
- All participants converge on one authoritative state version.

## Traceability

- UC: `UCs/UC-13.md`
- SC: `SCs/SC-13.md`
- AT: `ATs/AT-13.md`
- Spec: `specs/013-use-match-powerups/spec.md`
- Plan: `specs/013-use-match-powerups/plan.md`
- Research: `specs/013-use-match-powerups/research.md`
- Data model: `specs/013-use-match-powerups/data-model.md`
- Contract: `specs/013-use-match-powerups/contracts/in-match-powerup-activation-api.md`
