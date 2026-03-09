# ece493_2026w_group09 Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-03-01

## Active Technologies
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend framework, React UI, SQLite client for identity/profile data, existing Neo4j integration kept unchanged for gameplay graph (001-optional-player-account)
- SQLite for registration/account/profile writes; Neo4j unaffected by this feature scope (001-optional-player-account)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, session/token utilities, existing gameplay/session services (002-guest-play)
- Temporary session-domain data for guest session lifecycle; durable account/profile data ownership unchanged (002-guest-play)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, guest/session lifecycle services, token/session validation utilities (002-guest-play)
- Temporary session-domain guest lifecycle data; durable identity/profile ownership remains in account data store scope (002-guest-play)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, authentication service, session/token management utilities, profile retrieval service (003-secure-login)
- SQLite for identity/profile/account data; Neo4j ownership unchanged for gameplay graph validation (003-secure-login)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, profile retrieval service, session/token validation utilities, guest-session lifecycle service, React profile UI layer (004-view-player-profile)
- SQLite-backed account/profile ownership for identity and profile values; Neo4j gameplay graph ownership unchanged for this feature (004-view-player-profile)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, session/token validation utilities, real-time multiplayer transport layer, match-state service, React gameplay UI layer (040-update-match-realtime)
- SQLite for identity/profile ownership; Neo4j ownership unchanged for NHL graph/gameplay validation; live match state is session-domain runtime data for active matches (040-update-match-realtime)
- SQLite for identity/profile ownership; Neo4j ownership unchanged for NHL graph/gameplay validation; live match state and operational signals are session-domain runtime data for active matches and post-match review (040-update-match-realtime)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, matchmaking service, session/token validation utilities, real-time event transport, React UI messaging layer (041-concurrent-match-handling)
- SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation; matchmaking queue/request/match lifecycle data is session-domain runtime data (041-concurrent-match-handling)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, matchmaking service, session/token validation utilities, real-time notification transport, React UI messaging layer (041-concurrent-match-handling)
- SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation; matchmaking request/queue/availability/notification state is session-domain runtime data (041-concurrent-match-handling)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, real-time multiplayer transport (WebSocket channel), match-state service, session/token validation utilities, React gameplay UI state layer (042-synchronize-turn-timers)
- SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation; turn/timer synchronization state and connection state are session-domain runtime data (042-synchronize-turn-timers)
- SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation; turn/timer synchronization and connection lifecycle state remain session-domain runtime data (042-synchronize-turn-timers)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, authoritative match-state service, real-time broadcast transport, action-validation service, session/token validation utilities, React gameplay state layer (043-server-authoritative-state)
- SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation; authoritative match/action validation outcomes and suspicious-action audit records are session-domain runtime data with operational audit retention per existing policy (043-server-authoritative-state)
- Session-domain runtime data for authoritative match state and action outcomes; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for gameplay graph validation (043-server-authoritative-state)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, gameplay validation services, match-state service, session/token validation utilities, real-time match transport, React gameplay UI messaging layer (044-invalid-player-errors)
- Session-domain runtime validation/turn state; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation (044-invalid-player-errors)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, match-state service, gameplay validation service, session/token validation utilities, real-time multiplayer transport, React gameplay submission UI layer (045-prevent-duplicate-submissions)
- Session-domain runtime data for submission/duplicate state; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL player-graph validation (045-prevent-duplicate-submissions)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, gameplay validation service, match-state service, session/token validation utilities, real-time update transport, React gameplay submission UI layer (045-prevent-duplicate-submissions)
- Session-domain runtime state for submissions/conflict resolution/dependency policy outcomes; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation (045-prevent-duplicate-submissions)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, authoritative match-state service, real-time multiplayer transport (WebSocket), session/token validation utilities, reconnect/resync orchestration utilities, React gameplay status UI layer (046-graceful-disconnect-handling)
- Session-domain runtime data for connection lifecycle, reconnect eligibility, timeout outcomes, and resync state; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation (046-graceful-disconnect-handling)
- Session-domain runtime data for connection lifecycle, reconnect eligibility, timeout outcomes, timeout-result dissemination records, and resync state; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation (046-graceful-disconnect-handling)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, gameplay validation service, session/token utilities, NHL graph path/teammate validation service (030-single-player-practice)
- Session-domain runtime data for active practice attempts/chains; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph + validation (030-single-player-practice)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, session/token validation utilities, gameplay result retrieval service, existing solo-practice attempt services (031-view-solution-steps)
- Session-domain runtime data for completed-attempt solution paths and solution-details reads; SQLite ownership unchanged for identity/profile; Neo4j ownership unchanged for NHL graph validation (031-view-solution-steps)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, solo challenge state service, gameplay validation service, session/token validation utilities, NHL graph teammate-validation service, React gameplay submission UI (032-validate-connection-steps)
- Session-domain runtime state for active challenge, draft submission, validation outcomes, and feedback timing; SQLite identity/profile ownership unchanged; Neo4j gameplay graph ownership unchanged (032-validate-connection-steps)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, completed-attempt retrieval service, session/token validation middleware, NHL graph path retrieval service, React result/path-view UI (033-view-connection-path)
- Session-domain runtime/result-view state for path display requests and cancellation; SQLite identity/profile ownership unchanged; Neo4j gameplay graph/path ownership unchanged (033-view-connection-path)
- Session-domain runtime/result-view request and feedback state; SQLite identity/profile ownership unchanged; Neo4j gameplay graph/path ownership unchanged (033-view-connection-path)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, completed-game retrieval service, session/token validation middleware, NHL graph path solver/validation service, React results-view UI (034-view-optimal-solution)
- Session-domain runtime request/feedback state; SQLite ownership unchanged for identity/profile/social data; Neo4j ownership unchanged for NHL graph/path validation data (034-view-optimal-solution)
- Session-domain runtime request/feedback/policy-observability state; SQLite ownership unchanged for identity/profile/social data; Neo4j ownership unchanged for NHL graph/path data (034-view-optimal-solution)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, session/token validation middleware, match setup service, powerup catalog/inventory service, React lobby/pre-match UI, Storybook-backed frontend component folders (012-select-prematch-powerups)
- Session-domain match-setup data for powerup option availability, loadout validation results, save-attempt lifecycle, and upcoming-match loadout assignment; SQLite identity/profile ownership unchanged; Neo4j NHL teammate graph ownership unchanged (012-select-prematch-powerups)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, real-time multiplayer transport, session/token validation utilities, match-state service, powerup rule validation service, React gameplay UI layer (013-use-match-powerups)
- SQLite ownership unchanged for identity/profile/session-backed account access; Neo4j ownership unchanged for NHL player graph validation; in-match powerup availability, activation outcomes, and reconnect synchronization remain session-domain runtime data (013-use-match-powerups)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, session/token validation utilities, authoritative match-state service, powerup consumption/finalization service, match log service, operational alerting hooks, React gameplay UI layer (014-consume-powerups)
- SQLite ownership unchanged for identity/profile/session-backed account access; Neo4j ownership unchanged for NHL player graph validation; in-match powerup counts, consumption outcomes, recovery incidents, and duplicate-delivery guards remain session-domain runtime data (014-consume-powerups)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, real-time multiplayer transport, session/token validation utilities, authoritative match-state service, match event/history service, reconnect/resync orchestration utilities, React gameplay UI layer (015-display-powerup-feedback)
- SQLite ownership unchanged for identity/profile/social/leaderboard data; Neo4j ownership unchanged for NHL player graph validation; powerup feedback events, reconnect summaries, malformed-payload recovery state, and in-match history entries remain session-domain runtime data (015-display-powerup-feedback)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, real-time multiplayer transport, session/token validation utilities, authoritative match-state service, reconnect/resync orchestration utilities, React gameplay UI layer (016-opponent-powerup-usage)
- SQLite ownership unchanged for identity/profile/social/leaderboard data; Neo4j ownership unchanged for NHL player graph validation; opponent powerup usage notices, reconnect summaries, delivery ordering metadata, and review records remain session-domain runtime data (016-opponent-powerup-usage)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, account/profile service, session/token validation utilities, ranked entry/queue service, React competitive profile and ranked-context UI components (025-maintain-player-elo)
- SQLite-backed account/profile data owns persistent ELO; Neo4j ownership for NHL player-graph gameplay validation remains unchanged (025-maintain-player-elo)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, authoritative match finalization service, account/profile service, session/token validation utilities, post-match result presentation layer, React post-match and competitive-rating UI components (026-update-match-elo)
- SQLite-backed account/profile data owns persistent ELO and match-linked rating update records; session-domain runtime/state-management services coordinate in-flight rating processing and pending reconciliation; Neo4j ownership for NHL player-graph gameplay validation remains unchanged (026-update-match-elo)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, match session service, account/profile rating retrieval service, session/token validation utilities, existing reconnect/resync orchestration utilities, React match-roster and participant-panel UI components (027-view-opponent-elo)
- SQLite-backed account/profile data owns persistent ELO retrieval and provisional or unrated status; session-domain match roster context determines which participants are in scope for the request; Neo4j ownership for NHL player-graph gameplay validation remains unchanged (027-view-opponent-elo)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, ranked matchmaking service, account/profile rating retrieval service, session/token validation utilities, match session creation service, real-time notification transport for queue and assignment updates, React queue-status and matchmaking feedback components, Storybook for constitution-required frontend component documentation (028-elo-matchmaking)
- SQLite-backed account/profile data owns persistent ELO retrieval and provisional or unrated status; matchmaking request, search-band, reservation, and assignment-attempt state are session-domain runtime data; Neo4j ownership for NHL teammate graph validation remains unchanged (028-elo-matchmaking)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, leaderboard retrieval service, account/profile rating retrieval service, session/token validation utilities, leaderboard ranking-policy evaluation, React leaderboard page and entry-list UI components, Storybook for constitution-required frontend component documentation (029-competitive-leaderboard)
- SQLite owns identity, profile, ELO, win-loss, and leaderboard-facing ranking data; leaderboard request and retry coordination state is transient request-domain runtime data; Neo4j ownership for NHL teammate graph validation remains unchanged (029-competitive-leaderboard)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, gameplay validation service, canonical player identity resolution service, match-state service, session/token validation utilities, real-time match transport, React gameplay submission/feedback UI layer (035-real-game-validation)
- Session-domain runtime validation outcomes and evidence references; SQLite ownership unchanged for identity/profile/social/leaderboards; Neo4j ownership unchanged for NHL player graph and teammate-validation evidence (035-real-game-validation)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, authoritative match-state service, connection-validation/evidence service, match-history retrieval service, session/token validation utilities, real-time match transport, React gameplay metadata-display UI, Storybook-backed frontend component folders (036-display-connection-metadata)
- Session-domain runtime metadata display state and review flags; SQLite ownership unchanged for identity/profile/social/leaderboards; Neo4j ownership unchanged for NHL player graph and teammate-evidence metadata (036-display-connection-metadata)
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, ingestion orchestration service, canonical player identity resolution service, Neo4j graph-access layer, validation query service, operational alerting/logging hooks, session/token validation utilities for approved admin controls (037-player-relationship-graph)
- Neo4j-owned NHL player graph data for canonical player nodes and teammate relationships; session-domain ingestion/recovery/indexing runtime state; SQLite ownership unchanged for identity/social/leaderboards (037-player-relationship-graph)

- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js web framework for auth/profile endpoints, React UI layer, SQLite client for identity/profile store, Neo4j driver for existing gameplay graph integrations (read-only impact for this feature) (001-optional-player-account)

## Project Structure

```text
src/
tests/
```

## Commands

npm test && npm run lint

## Code Style

JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend): Follow standard conventions

## Recent Changes
- 037-player-relationship-graph: Added JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, ingestion orchestration service, canonical player identity resolution service, Neo4j graph-access layer, validation query service, operational alerting/logging hooks, session/token validation utilities for approved admin controls
- 036-display-connection-metadata: Added JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, authoritative match-state service, connection-validation/evidence service, match-history retrieval service, session/token validation utilities, real-time match transport, React gameplay metadata-display UI, Storybook-backed frontend component folders
- 035-real-game-validation: Added JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, gameplay validation service, canonical player identity resolution service, match-state service, session/token validation utilities, real-time match transport, React gameplay submission/feedback UI layer


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
