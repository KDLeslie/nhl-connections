# Data Boundary Check: UC-22 Spectator Chain View

## Ownership Summary

| Data | Owner | Verification |
|---|---|---|
| Registered sessions and account identity | SQLite-backed auth/session models | Spectator access reads existing authenticated-session records only. No UC-22 schema changes were introduced. |
| Guest sessions | Session/guest session store | Guest spectator authorization checks existing guest-session lifecycle state only. |
| NHL player identity, teammate evidence, and display names | Neo4j-backed player relationship repository | Spectator chain snapshots resolve player names and evidence from the existing graph repository in read-only mode. |
| Live chain ordering, visibility mode, desync recovery, and read-only turn state | Session-domain runtime match services | UC-22 stores spectator chain visibility and active chain/submission state in runtime match state only. |

## Read And Write Boundaries

- No new SQLite tables, columns, migrations, or profile writes were added for UC-22.
- No new Neo4j writes were added for UC-22; spectator chain evidence is resolved from existing canonical player and teammate-validation data.
- The authoritative chain exposed to spectators is derived from runtime match submissions in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/matchRuntimeService.js`.
- Restricted visibility status is attached to runtime match state through `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/validation/matchRuntimeService.js` and enforced by `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/services/spectatorChainPolicy.js`.

## CR-002 Verification Notes

- Spectator HTTP routes in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/api/matches/routes.js` only expose read-only spectator endpoints.
- Spectator realtime updates in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/backend/src/realtime/spectatorChainWs.js` publish derived runtime state and never mutate participant gameplay data directly.
- Frontend consumers in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/services/spectatorChain.ts` use dedicated spectator-safe headers and never call mutating gameplay endpoints.
- The reused gameplay UI in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/TurnSubmissionPanel/TurnSubmissionPanel.tsx` is mounted in `readOnly` mode for spectators, so UI reuse does not expand data ownership or mutate match state.
