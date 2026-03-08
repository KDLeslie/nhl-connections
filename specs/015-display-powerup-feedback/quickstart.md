# Quickstart: Display Clear Feedback for Powerup Usage (UC-15)

## Objective

Verify that successful powerup use produces clear player-visible feedback, affected live-match UI updates, reviewable history, reconnect-time summary recovery for missed feedback, explicit partial-effect messaging, and fallback reconciliation for malformed payloads.

## Preconditions

- An active multiplayer match exists with at least two participants.
- Test sessions cover both `guest_user` and `registered_user` participant roles.
- The environment can observe:
  - live match updates for the initiating player
  - live match updates for a directly affected participant
  - shared state for an unaffected participant
  - in-match history entries
- The environment can simulate:
  - a successful powerup activation with an observable state change
  - a temporary disconnect for the initiating player
  - a partially applied powerup effect
  - malformed or incomplete feedback payload delivery to a client

## Validation Flow

### 1) Verify immediate clear feedback for successful powerup use (AT-15-01)
1. Open the live match as the initiating player.
2. Activate a valid powerup that changes current match state.

Expected:
- The system emits one authoritative feedback outcome for the successful use.
- The initiating player sees an explicit message naming the powerup and describing the effect.
- Affected UI elements update to match the message.
- A reviewable history entry is recorded during the active match.

### 2) Verify explicit feedback visibility for directly affected participants (clarification)
1. Trigger a successful powerup use that changes another participant's live match state.
2. Observe the initiating player, the directly affected participant, and an unaffected participant.

Expected:
- The initiating player sees the explicit feedback message.
- The directly affected participant also sees the explicit feedback message for the same authoritative outcome.
- The unaffected participant receives only the required state update and does not see the explicit message banner.

### 3) Verify reconnect-time summary recovery for missed feedback (AT-15-02 + clarification)
1. Disconnect the initiating player's client before the successful powerup feedback is delivered.
2. Trigger the successful powerup outcome.
3. Reconnect the initiating player's client.

Expected:
- The system resynchronizes the missed outcome.
- The reconnecting player receives a reconnect-time authoritative summary of the final powerup result rather than a replay of the original live message.
- The reconnecting player returns to the same authoritative state as connected participants.

### 4) Verify partial-effect messaging (AT-15-03)
1. Trigger a powerup outcome that can only be partially applied because of current match constraints.
2. Observe the resulting feedback and history entry.

Expected:
- Feedback explicitly distinguishes the applied portion from the unapplied portion.
- No message or visual treatment implies full success.
- History remains consistent with the same partial-effect meaning.

### 5) Verify malformed-payload fallback recovery (AT-15-04)
1. Deliver a malformed or incomplete powerup feedback payload to a client.
2. Observe client behavior.

Expected:
- The client shows fallback feedback instead of failing silently or crashing.
- The client requests or receives authoritative refresh data.
- The restored view matches current authoritative match state and preserves understanding of the powerup outcome.

### 6) Verify event ordering integrity (clarification-derived)
1. Trigger two successful powerup outcomes in close succession.
2. Observe live feedback ordering and resulting state versions across participants.

Expected:
- Participants interpret outcomes in authoritative order.
- A later outcome does not get overwritten by an older event version.
- History ordering matches the authoritative delivery order.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-15.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-15.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-15.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/015-display-powerup-feedback/contracts/powerup-feedback-sync-api.md`
