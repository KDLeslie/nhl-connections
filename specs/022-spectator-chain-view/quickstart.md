# Quickstart: View Full Connection Chain as Spectator

## Purpose

Validate spectator chain visibility, real-time updates, restricted-mode behavior, and resync recovery for UC-22.

## Preconditions

- A match exists with at least one chain entry.
- Spectator mode is enabled.
- Restricted mode can be toggled for a match.

## Local Checks

- Run `npm test` to execute automated tests.
- Run `npm run lint` to enforce style checks.
- Run `node --test backend/tests/unit/spectator-chain-services.test.js tests/contract/spectatorChainHttp.test.js tests/contract/spectatorChainWs.test.js tests/integration/spectatorChain*.test.js` for the backend UC-22 slice.
- Run `npm run test -w frontend -- src/services/spectatorChain.test.ts src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.test.tsx src/components/spectator/SpectatorChainView/SpectatorChainView.test.tsx src/components/spectator/SpectatorMatchShell/SpectatorMatchShell.test.tsx tests/integration/friends-ui.test.tsx` for the frontend UC-22 slice.

## Manual Verification Checklist

1. Accept a spectate invite as a registered user and confirm the spectator screen uses the same gameplay shell as participants, but with the search input disabled and spectator copy shown.
2. Repeat the same flow as a guest spectator and confirm the read-only gameplay shell still loads.
3. Open the chain view and confirm entries appear in chronological order with the most recent highlighted.
4. Trigger a valid move and confirm the chain appends a new entry in real time without duplicating earlier entries.
5. Join mid-match and confirm a loading state appears until the full snapshot is available.
6. Simulate a long chain exceeding 50 entries and confirm older entries collapse behind the history toggle but remain accessible.
7. Enable restricted mode during live play and confirm the exact message `Chain view unavailable in this match.` is shown until match completion.
8. After match completion, confirm the chain becomes viewable in restricted mode.
9. Simulate a network drop or out-of-order update and confirm a resync replaces local data with the authoritative snapshot.
10. Fail snapshot retrieval repeatedly and confirm the UI retries automatically three times before showing the manual retry action.
11. Expand a chain entry and confirm evidence details (team + season) appear on demand.
