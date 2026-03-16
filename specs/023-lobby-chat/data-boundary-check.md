# UC-23 Data Boundary Check

## Runtime Ownership

- Lobby chat messages, delivery ordering, rate-limit counters, idempotency keys, reconnect queues, moderation audits, and realtime event fan-out remain session-domain runtime state only.
- No UC-23 code path writes lobby chat message content or moderation outcomes into SQLite.
- No UC-23 code path writes any lobby chat state into Neo4j.

## Verified Boundaries

- `backend/src/lobby/chat/*` stores message, retry, moderation, and metric state in in-memory runtime services.
- `backend/src/api/server.js` wires UC-23 services alongside the existing lobby runtime context without adding any new SQLite or Neo4j repositories.
- Existing SQLite-backed account and profile models remain read-only inputs for session resolution.
- Existing Neo4j-backed gameplay validation services remain untouched by lobby chat sends, history reads, or reconnect resend handling.

## Result

- PASS: UC-23 preserves the planned SQLite/Neo4j no-write boundary and keeps lobby chat scoped to ephemeral lobby runtime state.
