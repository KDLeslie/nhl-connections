# Repo Map: UC-22 Spectator Chain View

## Application Roots

- Backend root: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend`
- Frontend root: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend`
- Shared cross-feature tests root: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests`

## Backend Extension Points

| Concern | Absolute path | Notes |
|---|---|---|
| HTTP route registration | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/routes.js` | Extends `/api/matches/:matchId/spectator/*` read-only routes. |
| Server composition | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/server.js` | Wires spectator access, snapshot services, controllers, and realtime transport. |
| Spectator auth guard | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/auth/spectatorAccess.js` | Allows both `registered_user` and `guest_user` spectator sessions. |
| Realtime transport | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/spectatorChainWs.js` | In-memory publish/subscribe transport for `chain.snapshot`, `chain.update`, `chain.restricted`, `chain.resync_required`, and `chain.error`. |
| Authoritative chain snapshot | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/spectatorChainSnapshot.js` | Reads session-domain match chain state and optional evidence. |
| Ordering + resync helpers | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/spectatorChainOrdering.js` | Flags gaps, duplicates, and out-of-order updates for recovery. |
| Runtime match state | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/matchRuntimeService.js` | Stores live chain/submission state plus spectator visibility mode. |
| Shared turn-state read model | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/matchTurnStateService.js` | Supplies read-only turn-state snapshots reused by the spectator gameplay shell. |

## Frontend Extension Points

| Concern | Absolute path | Notes |
|---|---|---|
| Spectator shell | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/spectator/SpectatorMatchShell/SpectatorMatchShell.tsx` | Reuses participant gameplay UI in read-only mode. |
| Shared gameplay panel | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/TurnSubmissionPanel/TurnSubmissionPanel.tsx` | Spectator mode reuses this component with input disabled and spectator-safe loaders. |
| Chain view | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx` | Handles snapshot load, retry, resync, collapse, and realtime updates. |
| Chain entry | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.tsx` | Renders one ordered link with on-demand evidence. |
| Spectator API client | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/spectatorChain.ts` | Fetches spectator turn state, chain snapshots, evidence, and realtime subscriptions. |
| Friends entry point | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/friends/FriendsPanel.tsx` | Mounts the active spectator experience after accepting a spectate invite. |
| Styling surface | `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/app.css` | Keeps spectator view aligned with the existing match-shell visual language. |

## Test Harnesses

- Backend test app factory: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/helpers/test-app.js`
- Backend HTTP helper wrappers: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/helpers/http.js`
- UC-22 scenario harness: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/helpers/uc22-test-harness.js`
- Backend feature unit tests: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/tests/unit/spectator-chain-services.test.js`
- Backend feature contract tests: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/spectatorChainHttp.test.js`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/contract/spectatorChainWs.test.js`
- Backend feature integration tests: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/tests/integration/spectatorChainView.test.js` and companion `spectatorChain*.test.js` files in the same directory
- Frontend component + integration tests: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/spectator/`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/tests/integration/friends-ui.test.tsx`
