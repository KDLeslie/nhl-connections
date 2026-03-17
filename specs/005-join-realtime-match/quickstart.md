# Quickstart: Join Real-Time Multiplayer Match

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\005-join-realtime-match\spec.md`

## Goal

Verify that a player can join a live match (random or private) and receive synchronized state with clear error handling.

## Preconditions

- Backend and frontend dev servers are running using the project-standard workflow.
- Realtime server is reachable.
- A private lobby with available capacity exists for the private-join path.

## Steps

1. Open the app and navigate to the main menu.
2. Select **Join Match**.
3. Choose **Random Match** and confirm.
4. Verify that the match screen loads, a player slot is assigned, and synchronized state appears.
5. Return to the menu and choose **Private Lobby**.
6. Enter a valid lobby code and confirm.
7. Verify the lobby match state and participant list update.

## Error Path Spot Checks

- Enter an invalid/expired lobby code and confirm a clear rejection message appears.
- Attempt to join a full lobby and verify the "lobby full" path offers alternatives.
- Simulate realtime connection failure and verify retry is offered.
- Wait for the 60-second Random Match timeout and verify the retry/alternative options.

## Validation Notes (2026-03-16)

- Automated acceptance coverage for AT-05 is implemented in `backend/tests/acceptance/join-match.at-05.acceptance.test.js`.
- Contract coverage for `/api/matches/join` and realtime events is implemented in:
  - `backend/tests/contract/joinMatch.openapi.test.js`
  - `backend/tests/contract/realtime-events.test.js`
- Integration and threshold checks are implemented in:
  - `backend/tests/integration/joinRandomMatch.test.js`
  - `backend/tests/integration/joinPrivateLobby.test.js`
  - `backend/tests/integration/joinFailures.test.js`
  - `backend/tests/integration/joinMetrics.test.js`
