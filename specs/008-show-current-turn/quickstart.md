# Quickstart: See Whose Turn It Is

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\008-show-current-turn\spec.md`

## Goal
Verify that all participants can see the current turn indicator and timer, and that the UI stays correct across turn advances, reconnects, desync recovery, and spectator mode.

## Steps

1. Start a match and set Player A as active.
2. Verify Current Turn indicator, highlight, and countdown timer are visible to all participants.
3. Advance the turn to Player B and confirm all clients update within 1 second.
4. Disconnect Player C, advance the turn, then reconnect Player C and confirm immediate snapshot sync.
5. Simulate missed realtime updates and verify the client shows a resyncing state and requests a snapshot.
6. Disconnect the active player and confirm the UI pauses with a waiting-for-reconnect message.
7. Join as spectator and confirm the indicator is visible while inputs are disabled.

## Expected Results

- Turn indicator and timer are correct for all participants.
- Resyncing state appears during desync recovery.
- Active-player disconnect pauses the turn with clear messaging.
- Spectators cannot interact with gameplay but see turn state.

## Validation Results

- Automated acceptance suite `backend/tests/acceptance/turn-state.at-08.acceptance.test.js` passes all AT-08 scenarios.
- Contract suites `turnStateSnapshot.contract.test.js` and `turnStateEvents.contract.test.js` pass with required payload fields.
- Integration suites `turnIndicator.*.test.js` pass for display, advance, reconnect, resync, disconnect pause, and spectator flows.
- Observed branch coverage gates remain at 100% thresholds for backend and frontend workspaces.
