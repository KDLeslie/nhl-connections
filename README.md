# ECE493 NHL Connections

On bash, run `export CODEX_HOME="$PWD/.codex"` before development.

## Workspace Setup

1. Use Node.js `v20.20.1` for this repository. If you use `nvm`, run `nvm use` from the repository root.
2. Install dependencies from the repository root with `npm install`.
3. Copy `backend/.env.example` to `backend/.env` if you need local overrides.
   - To prefer production Neo4j data in local dev and auto-fallback to local Neo4j when unavailable:
     - Set `GRAPH_NEO4J_ENABLED=true`
     - Set `GRAPH_NEO4J_URI`, `GRAPH_NEO4J_USERNAME`, `GRAPH_NEO4J_PASSWORD` to production values
     - Leave `GRAPH_NEO4J_FALLBACK_ENABLED=true` and set `GRAPH_NEO4J_FALLBACK_*` to your local Neo4j values
4. Run the main checks from the repository root:
   - `npm test`
   - `npm run test:coverage`
   - `npm run lint`
   - `npm run build`
   - `npm run prepush` for the pre-push hook gate: build, lint, and coverage-backed tests
   - `npm run prepush:full` as an alias for the same full gate

## Focused Commands

- Backend only:
  - `npm run test -w backend`
  - `npm run coverage -w backend`
  - `npm run dev -w backend`
- Frontend only:
  - `npm run test -w frontend`
  - `npm run coverage -w frontend`
  - `npm run build -w frontend`

## Production Deployment

- Deployment artifacts and local-host runbook: `docs/production-deployment.md`
- Beginner end-to-end local hosting guide: `docs/deploy-free-local-beginner.md`
- Compose stack file: `docker-compose.production.yml`
- Production env templates: 
  - `deploy/production/backend.env.example`
  - `deploy/production/neo4j.env.example`

## Feature Scope

This repository currently includes the UC-01 optional player account implementation
scaffold under `backend/` and `frontend/`, with automated contract, integration,
acceptance, and component tests mapped to the feature artifacts in `specs/001-optional-player-account/`.
