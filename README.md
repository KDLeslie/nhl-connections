# ECE493 NHL Connections

This README is a full from-scratch setup and operations guide for this repository.

If you are just looking for a general user guide, please go to `docs/User-Guide.pdf`.

If you just want to try using the application without the hassle of setting up, please visit http://ece493group09.duckdns.org/.
Only continue if you want to learn how to set up the repository to run tests, or if you truly are interested in running it locally.
The production site works just fine, we promise :)

It covers:

- Linux development setup
- Windows development setup
- running the app locally for development
- running tests and coverage
- building the project
- deploying the project on your own computer with Docker Compose
- using your own local SQLite database
- using your own local Neo4j database
- populating your own graph data instead of using production
- connecting your local backend to the production Neo4j database

This repository is a Node.js monorepo with two workspaces:

- `backend/` contains the API server and SQLite-backed account/profile/auth data
- `frontend/` contains the React/Vite frontend

The repository root `package.json` coordinates both workspaces.

## 1. What You Actually Need To Know First

Before you start, these are the most important facts about this project:

1. Use Node.js `20.20.1`.
2. Run `npm install` from the repository root, not from inside `backend/` or `frontend/` first.
3. For normal local development, the active environment file is `backend/.env`.
4. For Docker Compose deployment, the active environment files are:
   - `deploy/production/backend.env`
   - `deploy/production/neo4j.env`
5. SQLite schema creation is automatic.
   - The backend creates the SQLite file if it does not exist.
   - The backend also runs all SQL migrations automatically on startup.
6. Neo4j is optional for a minimal backend boot, but graph-dependent features need graph data to be useful.
7. The safest local path is:
   - use your own local SQLite file
   - use your own local Neo4j instance
   - populate it with the provided dataset refresh tooling
8. If you connect to production Neo4j from your dev machine, do not run graph-writing admin flows unless you intentionally want to change production data.
9. We suggest that you do NOT try hosting this locally using Docker. We provide the steps, but it is not worth the hassle. Instead, we suggest that you access the app in the following order (in case the earlier ones do not work for whatever reason):
   - Access the application using the URL http://ece493group09.duckdns.org/
   - Run the app locally, just using the standard `npm run dev` commands. Please use this way to run tests as well.
   - Deploy the app using Docker.

## 2. Repository Layout

Important files and directories:

- `package.json` - root workspace scripts
- `package-lock.json` - lockfile
- `backend/package.json` - backend scripts
- `frontend/package.json` - frontend scripts
- `backend/.env.example` - local backend env template
- `deploy/production/backend.env.example` - Docker Compose backend env template
- `deploy/production/neo4j.env.example` - Docker Compose Neo4j env template
- `docker-compose.production.yml` - production-like local deployment stack
- `backend/src/api/server.js` - backend entrypoint
- `frontend/vite.config.ts` - frontend dev server config
- `backend/src/db/sqlite.js` - SQLite connection and migration runner
- `backend/src/db/migrations/` - SQLite schema migrations
- `scripts/manual-dataset-refresh-range.mjs` - populate dataset snapshots and sync Neo4j
- `scripts/append-historic-seasons-to-neo4j.mjs` - append older historical data from SQLite into Neo4j
- `docs/production-deployment.md` - Linux-focused production deployment notes
- `docs/deploy-free-local-beginner.md` - longer Linux hosting guide

## 3. Default Ports

Local development ports:

- Frontend dev server: `5173`
- Backend API server: `3100`
- Neo4j Browser: `7474`
- Neo4j Bolt: `7687`

Docker Compose deployment ports:

- Caddy reverse proxy: `80`
- Caddy TLS port: `443`
- Neo4j Browser: `7474`
- Neo4j Bolt: `7687`

## 4. Prerequisites

You need these tools installed before doing anything else:

- Git
- Node.js `20.20.1`
- npm
- Docker
- Docker Compose support through `docker compose`

Optional but very helpful:

- `sqlite3` CLI for inspecting the local SQLite database
- Neo4j Browser through `http://localhost:7474`
- a code editor such as VS Code

### 4.1 Node Version Requirement

This repo explicitly expects:

```text
Node.js 20.20.1
```

If you use a different Node version, native backend packages such as `argon2` and `better-sqlite3` may fail or need rebuilding.

## 5. Linux Development Setup From Scratch

These steps assume a bash-compatible shell.

### 5.1 Clone The Repository

Please use the ECE Git server repository: `ece493_2026w_group09@gitrepo.ece.ualberta.ca:ece493_2026w_group09.git`.
Ensure you have proper SSH access.

```bash
git clone <YOUR_REPOSITORY_URL>
cd ece493_2026w_group09
```

### 5.2 Install Node.js 20.20.1

If you already have the correct version:

```bash
node -v
npm -v
```

If you use `nvm`, install and switch to the correct version:

```bash
nvm install 20.20.1
nvm use 20.20.1
node -v
```

The version printed by `node -v` should be `v20.20.1`.

### 5.3 Install Dependencies

From the repository root:

```bash
npm install
```

What this does:

- installs root dependencies
- installs backend workspace dependencies
- installs frontend workspace dependencies
- runs the repo `prepare` script
- installs the repo Git hooks

### 5.4 Create The Local Backend Env File

Copy the template:

```bash
cp backend/.env.example backend/.env
```

Open it in your editor and review it:

```bash
nano backend/.env
```

For the simplest local setup, these defaults are enough:

```env
PORT=3100
SQLITE_DB_PATH=./.data/registration.sqlite
GRAPH_NEO4J_ENABLED=false
GRAPH_NEO4J_FALLBACK_ENABLED=true
GRAPH_NEO4J_FALLBACK_URI=neo4j://localhost:7687
GRAPH_NEO4J_FALLBACK_USERNAME=neo4j
GRAPH_NEO4J_FALLBACK_PASSWORD=change_me
```

Important note:

- `backend/.env` is the file the local backend actually reads at startup.
- The root `.env.example` is not the main local startup file for normal development.

### 5.5 Start The Backend

From the repository root:

```bash
npm run dev -w backend
```

What happens:

- the backend reads `backend/.env`
- it creates the SQLite database file if needed
- it runs SQLite migrations automatically
- it starts listening on port `3100`

If successful, you should see a message similar to:

```text
Feature API listening on port 3100.
```

### 5.6 Start The Frontend

Open a second terminal at the repository root and run:

```bash
npm run dev -w frontend
```

The Vite frontend will start on:

```text
http://localhost:5173
```

The frontend automatically proxies `/api` requests to `http://localhost:3100`.

### 5.7 Open The App

Open this in your browser:

```text
http://localhost:5173
```

## 6. Windows Development Setup From Scratch

These steps assume PowerShell. Git Bash also works for most commands.

### 6.1 Clone The Repository

```powershell
git clone <YOUR_REPOSITORY_URL>
cd ece493_2026w_group09
```

### 6.2 Install Node.js 20.20.1

Use one of these approaches:

- install Node.js `20.20.1` directly
- use `nvm-windows`
- use `fnm`

Verify the version:

```powershell
node -v
npm -v
```

You want:

```text
v20.20.1
```

### 6.3 Install Dependencies

From the repository root:

```powershell
npm install
```

If `argon2` or `better-sqlite3` fails to install on Windows:

1. make sure you are really on Node `20.20.1`
2. run `npm install` again
3. if needed, run:

```powershell
npm rebuild -w backend argon2 better-sqlite3
```

### 6.4 Create The Local Backend Env File

```powershell
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` in your editor.

For the simplest local setup, these defaults are fine:

```env
PORT=3100
SQLITE_DB_PATH=./.data/registration.sqlite
GRAPH_NEO4J_ENABLED=false
GRAPH_NEO4J_FALLBACK_ENABLED=true
GRAPH_NEO4J_FALLBACK_URI=neo4j://localhost:7687
GRAPH_NEO4J_FALLBACK_USERNAME=neo4j
GRAPH_NEO4J_FALLBACK_PASSWORD=change_me
```

### 6.5 Start The Backend

```powershell
npm run dev -w backend
```

### 6.6 Start The Frontend

Open a second PowerShell window in the repository root and run:

```powershell
npm run dev -w frontend
```

### 6.7 Open The App

Open:

```text
http://localhost:5173
```

## 7. Minimum Setup Versus Full Graph Setup

There are two realistic local development modes.

### 7.1 Minimum Local Setup

Use this when you only need:

- auth and registration work
- SQLite-backed profile/account features
- frontend development
- tests

In this mode:

- `GRAPH_NEO4J_ENABLED=false`
- local Neo4j is not required

The backend still starts, but graph-backed gameplay and validation features will not have real relationship data.

### 7.2 Full Local Setup

Use this when you need:

- graph-backed gameplay
- teammate validation
- dataset refresh work
- more realistic local behavior

In this mode:

- run your own Neo4j instance locally
- point the backend at it
- populate it with data using the dataset refresh tooling

## 8. How To Start Your Own Local Neo4j Database

The easiest cross-platform way is Docker.

### 8.1 Linux Command

```bash
docker run --name ece493-neo4j \
  -p 7474:7474 \
  -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/change_me \
  -d neo4j:5.26-community
```

### 8.2 Windows PowerShell Command

```powershell
docker run --name ece493-neo4j `
  -p 7474:7474 `
  -p 7687:7687 `
  -e NEO4J_AUTH=neo4j/change_me `
  -d neo4j:5.26-community
```

### 8.3 Verify Neo4j Is Running

Open:

```text
http://localhost:7474
```

Default login:

- username: `neo4j`
- password: `change_me`

### 8.4 Point The Backend At Your Local Neo4j

Edit `backend/.env` and set:

```env
GRAPH_NEO4J_ENABLED=true
GRAPH_NEO4J_DATABASE=neo4j
GRAPH_NEO4J_URI=neo4j://localhost:7687
GRAPH_NEO4J_USERNAME=neo4j
GRAPH_NEO4J_PASSWORD=change_me
GRAPH_NEO4J_FALLBACK_ENABLED=false
```

Then restart the backend.

## 9. How Local Databases Work In This Project

This project uses two different kinds of persistence:

### 9.1 SQLite

SQLite stores account, auth, and profile-related data.

Examples:

- player accounts
- competitive profiles
- registration attempts
- authentication sessions
- MFA challenges
- friend data
- dataset refresh metadata and snapshots

The default local SQLite path is:

```text
backend/.data/registration.sqlite
```

That path comes from this default in `backend/.env.example`:

```env
SQLITE_DB_PATH=./.data/registration.sqlite
```

The backend automatically:

- creates the folder if needed
- creates the SQLite file if needed
- applies all SQL migrations in `backend/src/db/migrations/`

### 9.2 Neo4j

Neo4j stores NHL player relationship graph data used for gameplay and validation.

Examples:

- `(:CanonicalPlayer)` nodes
- `[:TEAMMATE]` relationships

## 10. How To Fill Your Own SQLite Database

There is no separate “seed SQLite” command for normal development because the application itself creates and populates the database.

The usual way to populate your own SQLite database is:

1. start the backend
2. start the frontend
3. create accounts through the UI or API
4. log in and use features

### 10.1 The Simplest Way: Use The UI

1. start backend
2. start frontend
3. open `http://localhost:5173`
4. create an account from the registration UI

That automatically writes rows into SQLite.

### 10.2 Create An Account Through The API Instead

Linux or macOS:

```bash
curl -i \
  -X POST http://localhost:3100/api/players/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "dev_user",
    "email": "dev_user@example.com",
    "password": "StrongPass123"
  }'
```

Windows PowerShell:

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3100/api/players/register `
  -ContentType "application/json" `
  -Body '{"username":"dev_user","email":"dev_user@example.com","password":"StrongPass123"}'
```

Registration rules enforced by the backend:

- username is required
- email is required and must be valid
- password is required
- password must be at least 8 characters
- password must include letters and numbers

### 10.3 Verify SQLite Was Populated

If you have `sqlite3` installed:

```bash
sqlite3 backend/.data/registration.sqlite ".tables"
```

Useful tables you should see:

- `player_accounts`
- `player_competitive_profiles`
- `registration_idempotency`
- `registration_attempts`
- `player_account_security`
- `authenticated_sessions`
- `mfa_challenges`
- `friendships`
- `friend_requests`
- `dataset_refresh_runs`
- `dataset_refresh_candidate_versions`
- `dataset_refresh_published_versions`

Useful inspection queries:

```bash
sqlite3 backend/.data/registration.sqlite "SELECT account_id, username, email_canonical, created_at FROM player_accounts;"
sqlite3 backend/.data/registration.sqlite "SELECT profile_id, account_id, elo_rating FROM player_competitive_profiles;"
sqlite3 backend/.data/registration.sqlite "SELECT refresh_run_id, run_status, scheduled_start_at FROM dataset_refresh_runs ORDER BY actual_start_at DESC LIMIT 10;"
```

## 11. How To Reset Your Local SQLite Database

First stop the backend.

Then delete the SQLite file.

Linux:

```bash
rm -f backend/.data/registration.sqlite
```

Windows PowerShell:

```powershell
Remove-Item -Force backend/.data/registration.sqlite
```

Then start the backend again:

```bash
npm run dev -w backend
```

or on Windows:

```powershell
npm run dev -w backend
```

The backend will recreate the file and rerun migrations automatically.

## 12. How To Fill Your Own Neo4j Database

If you do not want to use production Neo4j, the supported local path is:

1. run your own local Neo4j
2. point the backend to it
3. populate dataset snapshots into SQLite
4. sync the published dataset into Neo4j

The main script for this is:

```text
scripts/manual-dataset-refresh-range.mjs
```

What it does:

- fetches NHL source data for a date range
- creates refresh runs and dataset snapshot rows in SQLite
- publishes datasets into SQLite
- syncs the final published dataset into Neo4j

### 12.1 Prepare Your Local Backend Env

Make sure `backend/.env` has the local Neo4j connection enabled:

```env
PORT=3100
SQLITE_DB_PATH=./.data/registration.sqlite
GRAPH_NEO4J_ENABLED=true
GRAPH_NEO4J_DATABASE=neo4j
GRAPH_NEO4J_URI=neo4j://localhost:7687
GRAPH_NEO4J_USERNAME=neo4j
GRAPH_NEO4J_PASSWORD=change_me
GRAPH_NEO4J_FALLBACK_ENABLED=false
DATASET_REFRESH_INTERNAL_CALLER_SECRET=change_me
DATASET_REFRESH_SOURCE_API_TOKEN=change_me
DATASET_REFRESH_WEB_API_BASE_URL=https://api-web.nhle.com
```

### 12.2 Run A Manual Dataset Backfill

Important detail:

- the script defaults to `deploy/production/backend.env`
- for local development, it is safer to pass explicit paths

Linux:

```bash
node scripts/manual-dataset-refresh-range.mjs \
  --start 2024-10-01 \
  --end 2025-06-30 \
  --env-file backend/.env \
  --sqlite-path backend/.data/registration.sqlite \
  --neo4j-uri neo4j://localhost:7687 \
  --restart-backend false
```

Windows PowerShell:

```powershell
node scripts/manual-dataset-refresh-range.mjs `
  --start 2024-10-01 `
  --end 2025-06-30 `
  --env-file backend/.env `
  --sqlite-path backend/.data/registration.sqlite `
  --neo4j-uri neo4j://localhost:7687 `
  --restart-backend false
```

Notes:

- choose the date range you actually want
- a larger date range means more data and a longer run
- after it completes, restart the backend if it was already running

### 12.3 Verify That Neo4j Was Filled

Open Neo4j Browser at:

```text
http://localhost:7474
```

Run these Cypher queries:

```cypher
MATCH (p:CanonicalPlayer)
RETURN count(p) AS playerCount;
```

```cypher
MATCH ()-[r:TEAMMATE]->()
RETURN count(r) AS relationshipCount;
```

If both counts are greater than zero, your local graph has been populated.

### 12.4 Add Older Historical Seasons Later

If your SQLite database already has dataset snapshots and you want to append older historical seasons into Neo4j, use:

```bash
node scripts/append-historic-seasons-to-neo4j.mjs \
  --source-sqlite-path backend/.data/registration.sqlite \
  --neo4j-uri neo4j://localhost:7687 \
  --neo4j-username neo4j \
  --neo4j-password change_me \
  --start-year 1980 \
  --end-year 1999 \
  --apply
```

## 13. How To Connect Your Local Backend To The Production Neo4j Database

This section covers production Neo4j only, not production SQLite.

### 13.1 What Happens When You Point The Backend At Production Neo4j

When `GRAPH_NEO4J_ENABLED=true`, the backend:

- connects to Neo4j on startup
- ensures the Neo4j uniqueness constraint exists
- hydrates the in-memory graph state from Neo4j
- can write graph changes when graph-writing flows run

That means connecting to production Neo4j is not automatically read-only.

### 13.2 Safe Rule When Connected To Production Neo4j

If your local backend points at production Neo4j, avoid these graph-writing paths unless you explicitly intend to change production:

- dataset refresh runs
- manual dataset backfill scripts
- graph ingestion admin endpoints
- historical append scripts
- any custom tooling that writes `CanonicalPlayer` or `TEAMMATE` data

It is much safer to use production Neo4j only for normal read-oriented local development and validation work.

### 13.3 Recommended Dev Configuration For Production Neo4j With Local Fallback

Edit `backend/.env` like this:

```env
GRAPH_NEO4J_ENABLED=true
GRAPH_NEO4J_DATABASE=neo4j
GRAPH_NEO4J_URI=http://ece493group09.duckdns.org/:7687
GRAPH_NEO4J_USERNAME=neo4j
GRAPH_NEO4J_PASSWORD=74613f6d687a8a0993c92ca288aa30c762df2c8c64a65b0d

GRAPH_NEO4J_FALLBACK_ENABLED=true
GRAPH_NEO4J_FALLBACK_DATABASE=neo4j
GRAPH_NEO4J_FALLBACK_URI=neo4j://localhost:7687
GRAPH_NEO4J_FALLBACK_USERNAME=neo4j
GRAPH_NEO4J_FALLBACK_PASSWORD=change_me
```

Why this is the best practical setup:

- your backend prefers production graph data
- if production is unavailable, the backend can fall back to your local Neo4j

### 13.4 Restart The Backend

```bash
npm run dev -w backend
```

or on Windows:

```powershell
npm run dev -w backend
```

If the production connection fails but fallback is configured correctly, the backend can use the fallback target instead.

## 14. How To Reset Your Local Neo4j Database

For the simple local Neo4j setup, the Neo4j data is stored in the Docker container.

If you remove the container, you delete that local Neo4j data.

To reset it:

```bash
docker rm -f ece493-neo4j
docker run --name ece493-neo4j \
  -p 7474:7474 \
  -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/change_me \
  -d neo4j:5.26-community
```

## 15. Running The Project For Development

Once everything is installed, the normal daily workflow is:

1. open a terminal in the repo root
2. start backend
3. open a second terminal in the repo root
4. start frontend
5. open the browser

Backend:

```bash
npm run dev -w backend
```

Frontend:

```bash
npm run dev -w frontend
```

Browser:

```text
http://localhost:5173
```

## 16. How To Stop Development Servers

In each terminal where a dev server is running, press:

```text
Ctrl+C
```

## 17. Tests

You do not need to manually start the backend or frontend before running the automated tests.

NOTE: Running tests is not currently supported on Windows. Please use Linux to properly run tests.

### 17.1 Run All Tests

From the repository root:

```bash
npm test
```

What this runs:

- backend test suite
- frontend test suite

### 17.2 Run Backend Tests Only

```bash
npm run test -w backend
```

The backend uses Node’s built-in test runner.

### 17.3 Run Frontend Tests Only

```bash
npm run test -w frontend
```

The frontend uses Vitest with a `jsdom` environment.

### 17.4 Run The Profile-Focused Test Subsets

Backend:

```bash
npm run test:profile -w backend
```

Frontend:

```bash
npm run test:profile -w frontend
```

## 18. Coverage

This repository enforces very strict coverage thresholds.

Backend coverage thresholds:

- branches: `100`
- functions: `100`
- lines: `100`
- statements: `100`

Frontend coverage thresholds:

- branches: `100`
- functions: `100`
- lines: `100`
- statements: `100`

### 18.1 Run Full Coverage For The Whole Repository

From the repository root:

```bash
npm run test:coverage
```

This runs:

- `npm run coverage -w backend`
- `npm run coverage -w frontend`

### 18.2 Run Backend Coverage Only

```bash
npm run coverage -w backend
```

The backend coverage command uses `c8`.

### 18.3 Run Frontend Coverage Only

```bash
npm run coverage -w frontend
```

The frontend coverage command uses Vitest with the V8 coverage provider.

### 18.4 Coverage Output

Built-in behavior today:

- both coverage commands print coverage summaries in the terminal
- frontend coverage also writes `frontend/coverage/lcov.info`

The frontend Vitest config is explicitly set to `reporter: ['text', 'lcov']`.

## 19. Linting

Run the full repo lint from the root:

```bash
npm run lint
```

This uses the root ESLint configuration.

## 20. Build

Run the full repo build from the root:

```bash
npm run build
```

What this does:

- runs the backend build script
- runs the frontend build script

Important note:

- the backend does not have a compiled build step
- the backend build script is effectively a no-op health check
- the frontend build creates the production bundle

The frontend production build output goes to:

```text
frontend/dist
```

## 21. Pre-Push Gate

If you want to run the same main checks expected before pushing:

```bash
npm run prepush
```

That runs:

1. backend native module verification
2. build
3. lint
4. full coverage-backed test execution

There is also an alias:

```bash
npm run prepush:full
```

## 22. Local Deployment On Your Own Computer With Docker Compose

This is the best way to run the whole stack locally in a production-like way.

This stack includes:

- `caddy`
- `frontend`
- `backend`
- `scheduler`
- `neo4j`

### 22.1 What This Deployment Is Good For

Use Docker Compose deployment when you want:

- the frontend served through a reverse proxy
- the backend and frontend running together
- SQLite persisted outside the container
- Neo4j running as part of the same stack
- something closer to production than `npm run dev`

### 22.2 Linux Deployment Setup

From the repository root:

```bash
cp deploy/production/backend.env.example deploy/production/backend.env
cp deploy/production/neo4j.env.example deploy/production/neo4j.env
```

Edit both files:

```bash
nano deploy/production/backend.env
nano deploy/production/neo4j.env
```

For a local-only deployment, update at least these values:

`deploy/production/backend.env`

```env
NODE_ENV=production
PORT=3100
SQLITE_DB_PATH=/data/sqlite/registration.sqlite
PRIVATE_LOBBY_INVITE_BASE_URL=http://localhost/lobbies
GRAPH_NEO4J_ENABLED=true
GRAPH_NEO4J_DATABASE=neo4j
GRAPH_NEO4J_URI=bolt://neo4j:7687
GRAPH_NEO4J_USERNAME=neo4j
GRAPH_NEO4J_PASSWORD=change_me
GRAPH_NEO4J_FALLBACK_ENABLED=false
DATASET_REFRESH_INTERNAL_CALLER_SECRET=replace_me
DATASET_REFRESH_SCHEDULER_ENABLED=false
DATASET_REFRESH_SCHEDULER_BASE_URL=http://backend:3100
```

`deploy/production/neo4j.env`

```env
NEO4J_AUTH=neo4j/change_me
```

Create the host directories:

```bash
mkdir -p ops-data/sqlite \
         ops-data/neo4j/data \
         ops-data/neo4j/logs \
         ops-data/neo4j/import \
         ops-data/caddy/data \
         ops-data/caddy/config \
         ops-data/backups
```

Start the stack:

```bash
docker compose -f docker-compose.production.yml up -d --build
```

Check service status:

```bash
docker compose -f docker-compose.production.yml ps
```

Open:

- app: `http://localhost`
- Neo4j Browser: `http://localhost:7474`

Important note:

- this local Compose setup is HTTP by default
- the checked-in `deploy/production/Caddyfile` has `auto_https off`
- if you later want scheduled refreshes in this local stack, set `DATASET_REFRESH_SCHEDULER_ENABLED=true` after you finish configuring the refresh-related env values

### 22.3 Windows PowerShell Deployment Setup

From the repository root:

```powershell
Copy-Item deploy/production/backend.env.example deploy/production/backend.env
Copy-Item deploy/production/neo4j.env.example deploy/production/neo4j.env
```

Edit both files in your editor.

Create the host directories:

```powershell
$dirs = @(
  "ops-data/sqlite",
  "ops-data/neo4j/data",
  "ops-data/neo4j/logs",
  "ops-data/neo4j/import",
  "ops-data/caddy/data",
  "ops-data/caddy/config",
  "ops-data/backups"
)
$dirs | ForEach-Object { New-Item -ItemType Directory -Force -Path $_ | Out-Null }
```

Start the stack:

```powershell
docker compose -f docker-compose.production.yml up -d --build
```

Check service status:

```powershell
docker compose -f docker-compose.production.yml ps
```

Open:

- app: `http://localhost`
- Neo4j Browser: `http://localhost:7474`

Important note:

- this local Compose setup is HTTP by default
- the checked-in `deploy/production/Caddyfile` has `auto_https off`
- if you later want scheduled refreshes in this local stack, set `DATASET_REFRESH_SCHEDULER_ENABLED=true` after you finish configuring the refresh-related env values

### 22.4 Stop The Docker Compose Stack

Linux or Windows:

```bash
docker compose -f docker-compose.production.yml down --remove-orphans
```

### 22.5 Rebuild And Restart The Stack

```bash
docker compose -f docker-compose.production.yml up -d --build
```

### 22.6 View Logs

Backend:

```bash
docker compose -f docker-compose.production.yml logs --tail=100 backend
```

Scheduler:

```bash
docker compose -f docker-compose.production.yml logs --tail=100 scheduler
```

Frontend:

```bash
docker compose -f docker-compose.production.yml logs --tail=100 frontend
```

Caddy:

```bash
docker compose -f docker-compose.production.yml logs --tail=100 caddy
```

Neo4j:

```bash
docker compose -f docker-compose.production.yml logs --tail=100 neo4j
```

## 23. How To Reset The Local Docker Deployment Data

Be careful with this section because it deletes local data.

### 23.1 Reset The Compose Stack And Remove Neo4j Named Volume

```bash
docker compose -f docker-compose.production.yml down --remove-orphans --volumes
```

### 23.2 Remove The SQLite File Stored On The Host

Linux:

```bash
rm -f ops-data/sqlite/registration.sqlite
```

Windows PowerShell:

```powershell
Remove-Item -Force ops-data/sqlite/registration.sqlite
```

Then bring the stack back up:

```bash
docker compose -f docker-compose.production.yml up -d --build
```

## 24. Scheduler Notes

The Compose deployment starts a separate scheduler container.

Important facts:

- it uses the same backend env file
- it expects `NODE_ENV=production`
- it uses `DATASET_REFRESH_INTERNAL_CALLER_SECRET`
- it calls the backend’s dataset refresh admin endpoints

If you are just doing local-only experiments and do not care about scheduled refreshes, you can still leave the scheduler service in the stack, but you should understand it can trigger graph updates if enabled.

## 25. Common Daily Commands

Install dependencies:

```bash
npm install
```

Start backend in dev mode:

```bash
npm run dev -w backend
```

Start frontend in dev mode:

```bash
npm run dev -w frontend
```

Run all tests:

```bash
npm test
```

Run full coverage:

```bash
npm run test:coverage
```

Run lint:

```bash
npm run lint
```

Run build:

```bash
npm run build
```

Run pre-push gate:

```bash
npm run prepush
```

Start production-like Docker deployment:

```bash
docker compose -f docker-compose.production.yml up -d --build
```

Stop production-like Docker deployment:

```bash
docker compose -f docker-compose.production.yml down --remove-orphans
```

## 26. Troubleshooting

### 26.1 `npm install` Fails On Backend Native Modules

Make sure:

- Node is exactly `20.20.1`
- you are running commands from the repo root

Then try:

```bash
npm rebuild -w backend argon2 better-sqlite3
```

If needed, do a clean reinstall:

```bash
rm -rf node_modules backend/node_modules frontend/node_modules
npm install
```

### 26.2 Backend Starts But Graph Features Do Not Work

Check:

- `GRAPH_NEO4J_ENABLED`
- `GRAPH_NEO4J_URI`
- `GRAPH_NEO4J_USERNAME`
- `GRAPH_NEO4J_PASSWORD`

Also make sure your Neo4j instance actually contains `CanonicalPlayer` and `TEAMMATE` data.

### 26.3 Frontend Loads But API Calls Fail

Check:

- backend is running on port `3100`
- frontend is running on port `5173`
- no other process is already occupying those ports

### 26.4 Docker Compose App Does Not Open At `http://localhost`

Check:

```bash
docker compose -f docker-compose.production.yml ps
docker compose -f docker-compose.production.yml logs --tail=100 caddy
docker compose -f docker-compose.production.yml logs --tail=100 frontend
docker compose -f docker-compose.production.yml logs --tail=100 backend
```

### 26.5 You Changed Node Versions And Backend Suddenly Broke

That usually means native modules were built for a different Node version.

Run:

```bash
npm rebuild -w backend argon2 better-sqlite3
```

## 27. Recommended Safe Development Setups

### 27.1 Safest General Setup

Use this for most contributors:

- local SQLite
- local Neo4j
- local frontend
- local backend
- no production database access

### 27.2 Safest Way To Use Production Neo4j

Use this only when you need production graph data:

- connect local backend to production Neo4j
- configure local Neo4j as fallback
- do not run graph-writing admin flows
- do not run dataset refresh or backfill scripts against production

### 27.3 Simplest No-Graph Setup

Use this when working on frontend, auth, SQLite-backed features, or tests:

- `GRAPH_NEO4J_ENABLED=false`
- no local Neo4j
- local backend
- local frontend

## 28. Related Documentation

If you need more deployment detail after this README:

- `docs/production-deployment.md`
- `docs/deploy-free-local-beginner.md`
- `backend/docs/graph-maintenance-operations.md`
- `backend/docs/dataset-refresh-scheduler-operations.md`

## 29. Final Notes

If you only want the fastest working local setup:

1. install Node `20.20.1`
2. run `npm install`
3. copy `backend/.env.example` to `backend/.env`
4. leave `GRAPH_NEO4J_ENABLED=false`
5. run `npm run dev -w backend`
6. run `npm run dev -w frontend`
7. open `http://localhost:5173`

If you want the full graph-backed setup:

1. do everything above
2. run your own Neo4j locally
3. set `GRAPH_NEO4J_ENABLED=true`
4. point `backend/.env` at local Neo4j
5. populate the graph with `scripts/manual-dataset-refresh-range.mjs`
6. restart the backend
