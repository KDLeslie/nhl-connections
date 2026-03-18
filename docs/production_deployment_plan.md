# Production Deployment Plan (Free Hosting + Auto Deploy + Centralized Data)

## 1. Goal

Deploy the app to a single always-on production environment at zero hosting cost, with:

- one centralized production data location (no per-developer production copies)
- automatic deployment from GitHub when code is pushed to `production`
- deployment only after CI checks pass
- daily UC-38 dataset refresh scheduling running in production

---

## 2. Decisions We Have Made

These decisions came from our discussion and are now the official plan.

1. Hosting platform: **Oracle Cloud Always Free** (single VM)
2. Runtime model: **Docker + Docker Compose** on that VM
3. Production topology: **single production instance**
4. Branch for release: **`production`**
5. Auto-deploy trigger: **GitHub Actions on push to `production`**
6. Deploy gate: **run checks first; deploy only if checks pass**
7. Scheduler style: **external scheduler process in production** (not in-process cron)
8. Scheduler frequency/time: **daily at 09:00 UTC** (fixed UTC)
9. Scheduler downtime policy: **catch up immediately on startup** for most recent missed slot
10. Overlap policy: **skip new run if a refresh is already in progress + alert**
11. Trigger method: scheduler **calls existing endpoint** `POST /api/admin/dataset-refresh/runs`
12. Scheduler auth: `backend_service` + `x-internal-caller-secret`
13. Trigger timestamp policy: use the **scheduled slot timestamp** (`scheduledStartAt == sourceCutoffAt`)
14. Retry policy: **3 retries with exponential backoff**
15. Alerting policy: **logs + email** to `jgilland@ualberta.ca`
16. Environment scope: scheduler enabled in **production only**
17. Delivery artifacts required: **tests + docs + deployment instructions**

---

## 3. Why This Architecture

## 3.1 Why one VM + Docker Compose

- It keeps operations simple for a student team.
- It keeps all production state in one place.
- It avoids paid managed services.
- It supports centralized persistence for SQLite/Neo4j and scheduler state.

## 3.2 Why scheduler runs on the VM (not GitHub cron)

- GitHub scheduled workflows are best-effort and can be delayed.
- Scheduled workflows have branch/default-branch behavior constraints.
- The VM process is closer to your runtime and database.
- If your app restarts, scheduler catch-up logic can run immediately.

## 3.3 Why production-only scheduler

- You want one canonical dataset and one canonical refresh lifecycle.
- Multiple environments writing to the same data source would create conflicts and confusion.

---

## 4. Target Production Topology

Single Oracle VM running `docker compose`:

1. `frontend` container (serves React build)
2. `backend` container (Node API)
3. `scheduler` container (runs `npm run start:dataset-refresh-scheduler -w backend`)
4. `neo4j` container (if using Neo4j in production)

Persistent volumes:

- SQLite file storage (`SQLITE_DB_PATH`) volume
- Neo4j data volume
- optional logs volume

Networking:

- Public ports: `80` and `443` (and `22` for SSH)
- Reverse proxy (Nginx/Caddy) optional but recommended

---

## 5. What Already Exists in the Codebase

The following production scheduler pieces are already implemented:

- external scheduler process entrypoint
- fixed UTC slot computation
- startup catch-up behavior
- overlap skip behavior
- retry/backoff trigger behavior
- SMTP alert support
- internal caller secret enforcement for `backend_service`
- durable SQLite persistence for dataset refresh runs/alerts/versions

You still need the container and infra/deploy wiring below.

---

## 6. End-to-End Step List

This is the full implementation checklist from zero to production.

## Phase A - Repository and branch governance

1. Create and protect `production` branch.
2. Enable required status checks for `production` branch merge/push policy.
3. Confirm required check names from `.github/workflows` are stable.
4. Decide who can push to `production` (ideally via PR only).
5. Enforce linear history/squash if desired.

## Phase B - Oracle Always Free VM setup

1. Create Oracle Cloud account and tenancy.
2. Provision one Always Free VM (Ubuntu recommended).
3. Reserve static public IP if available.
4. Open inbound security rules for `22`, `80`, `443`.
5. SSH to VM and update OS packages.

## Phase C - Server bootstrap

1. Install Docker Engine.
2. Install Docker Compose plugin.
3. Install `git`.
4. Create deploy user and app directory (for example `/opt/ece493-app`).
5. Clone repository to server.
6. Create production env file(s) on server (never commit secrets).

## Phase D - Containerization

1. Add backend Dockerfile.
2. Add frontend Dockerfile.
3. Add root `docker-compose.production.yml` with services:
   - `frontend`
   - `backend`
   - `scheduler`
   - `neo4j` (if required)
4. Add persistent volumes for SQLite and Neo4j.
5. Set `restart: unless-stopped` on long-running services.
6. Ensure scheduler service uses production-only env values.

## Phase E - Production environment variables

Create server-side production `.env` values including:

- app runtime:
  - `NODE_ENV=production`
  - `PORT=3100` (or internal only behind proxy)
- data storage:
  - `SQLITE_DB_PATH` pointing to mounted persistent volume
  - Neo4j connection values (`GRAPH_NEO4J_*`)
- dataset refresh scheduler:
  - `DATASET_REFRESH_INTERNAL_CALLER_SECRET`
  - `DATASET_REFRESH_SCHEDULER_ENABLED=true`
  - `DATASET_REFRESH_SCHEDULER_REQUIRE_PRODUCTION_MODE=true`
  - `DATASET_REFRESH_SCHEDULER_TRIGGER_HOUR_UTC=9`
  - `DATASET_REFRESH_SCHEDULER_STARTUP_CATCHUP_ENABLED=true`
  - `DATASET_REFRESH_SCHEDULER_MAX_TRIGGER_RETRIES=3`
  - `DATASET_REFRESH_SCHEDULER_RETRY_BASE_DELAY_MS=1000`
  - `DATASET_REFRESH_SCHEDULER_POLL_INTERVAL_MS=60000`
  - `DATASET_REFRESH_SCHEDULER_BASE_URL=http://backend:3100` (if compose internal network)
  - `DATASET_REFRESH_SCHEDULER_ALERT_EMAIL_TO=jgilland@ualberta.ca`
- SMTP alerts:
  - `DATASET_REFRESH_SMTP_HOST`
  - `DATASET_REFRESH_SMTP_PORT`
  - `DATASET_REFRESH_SMTP_SECURE`
  - `DATASET_REFRESH_SMTP_USER`
  - `DATASET_REFRESH_SMTP_PASSWORD`
  - `DATASET_REFRESH_SMTP_FROM`

## Phase F - GitHub Actions CI + CD pipeline

1. Keep existing CI workflow for tests/lint.
2. Add a production deploy workflow triggered on push to `production`.
3. In deploy workflow:
   - run or require CI checks first
   - SSH into VM
   - pull latest `production`
   - run `docker compose -f docker-compose.production.yml up -d --build`
   - optionally run health checks
4. Add GitHub repository secrets for deploy:
   - `PROD_SSH_HOST`
   - `PROD_SSH_USER`
   - `PROD_SSH_PRIVATE_KEY`
   - `PROD_DEPLOY_PATH`

## Phase G - DNS/TLS (recommended)

1. Point free domain/subdomain to VM public IP.
2. Configure TLS using Caddy or Nginx + Let's Encrypt.
3. Route:
   - `/api` -> backend
   - `/` -> frontend
4. Enforce HTTPS redirect.

## Phase H - First production release

1. Merge/deploy to `production`.
2. Confirm containers are healthy.
3. Confirm backend API reachable.
4. Confirm frontend loads and can call backend.
5. Verify scheduler startup logs.
6. Verify one manual dataset refresh trigger works.
7. Verify next 09:00 UTC scheduled run executes.
8. Verify alert email path with a controlled failure test.

## Phase I - Operational guardrails

1. Add basic server monitoring:
   - container restart status
   - disk usage
   - memory pressure
2. Add backup jobs:
   - SQLite file backup nightly
   - Neo4j data backup nightly
3. Store backups on separate disk/object storage if possible.
4. Document restore procedure and test it once.

---

## 7. Suggested GitHub Actions Deployment Flow

Recommended workflow logic:

1. Trigger: `push` to `production`
2. Job A: `verify` (lint + tests)
3. Job B: `deploy` (needs `verify`, runs only on success)
4. Deploy step on VM:
   - `git fetch --all --prune`
   - `git checkout production`
   - `git pull --ff-only`
   - `docker compose -f docker-compose.production.yml up -d --build`
   - `docker compose ps`

Optional improvements:

- add post-deploy smoke test endpoint checks
- add rollback command script if compose fails

---

## 8. Scheduler Placement Decision (Final)

We considered GitHub-scheduled workflows for daily refresh triggering.

Final decision: **do not use GitHub as primary scheduler**.

Use the in-production scheduler container instead because it:

- runs close to the production runtime and database
- has deterministic startup catch-up behavior
- avoids GitHub schedule timing uncertainty
- keeps scheduler auth and network path internal to the deployment

Optional: add GitHub cron later only as a secondary watchdog/alert signal.

---

## 9. Risk Register and Mitigations

1. VM outage risk
- Mitigation: backups + documented restore + fast redeploy scripts

2. Secret leakage risk
- Mitigation: keep all production secrets in GitHub Secrets and VM env files only

3. Accidental deployment risk
- Mitigation: protect `production` branch and require CI checks

4. Scheduler duplicate trigger risk
- Mitigation: slot uniqueness + in-progress overlap rejection already implemented

5. Data corruption risk
- Mitigation: persistent volumes + regular backups + restore drill

6. Free-tier resource exhaustion risk
- Mitigation: monitor disk/memory and prune unused images/containers

---

## 10. Minimum Command Checklist (Operator Runbook)

On VM (first boot):

1. install docker/compose/git
2. clone repo
3. create production env file(s)
4. run compose up

For each deploy (automated by Actions):

1. checkout `production`
2. pull latest
3. compose up -d --build
4. verify health

For manual emergency restart:

1. `docker compose -f docker-compose.production.yml restart backend scheduler`
2. inspect logs for scheduler/back-end

---

## 11. Immediate Next Actions (in order)

1. Create `docker-compose.production.yml` and Dockerfiles.
2. Add production deploy GitHub Actions workflow for `production` branch.
3. Provision Oracle VM and install Docker.
4. Configure production env + secrets.
5. Run first manual deployment and smoke tests.
6. Validate scheduler at next 09:00 UTC slot.
7. Add nightly backup job and restore test.

---

## 12. Definition of Done

This plan is complete when all are true:

1. Push to `production` triggers CI then deploy automatically.
2. Production app is reachable from one stable URL/IP.
3. SQLite/Neo4j data persists across redeploys and reboots.
4. Scheduler triggers daily at 09:00 UTC in production.
5. Startup catch-up works after downtime.
6. Overlap skip and alert behavior works.
7. Failed scheduler trigger sends email + logs.
8. Backup and restore steps are documented and tested.

