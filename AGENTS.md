# ece493_2026w_group09 Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-03-01

## Active Technologies
- JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend framework, React UI, SQLite client for identity/profile data, existing Neo4j integration kept unchanged for gameplay graph (001-optional-player-account)
- SQLite for registration/account/profile writes; Neo4j unaffected by this feature scope (001-optional-player-account)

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
- 001-optional-player-account: Added JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend framework, React UI, SQLite client for identity/profile data, existing Neo4j integration kept unchanged for gameplay graph

- 001-optional-player-account: Added JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js web framework for auth/profile endpoints, React UI layer, SQLite client for identity/profile store, Neo4j driver for existing gameplay graph integrations (read-only impact for this feature)

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
