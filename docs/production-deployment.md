# Production Deployment Guide (Local Linux Host)

This runbook targets hosting on your own Linux computer instead of Oracle.

For a full beginner walkthrough, use:

- `docs/deploy-free-local-beginner.md`

## Confirmed Decisions Applied

- Host production on one local Linux machine
- One compose stack with `frontend`, `backend`, `scheduler`, and `neo4j`
- Caddy reverse proxy in front of frontend/backend
- Public internet + local access
- Auto deploy from GitHub is supported through a self-hosted GitHub Actions runner
- Auto deploy on push to `production` (manual dispatch also supported)
- Short deployment downtime is acceptable
- Scheduler alert recipients remain editable by env var
- Rollback is manual

## Deployment Artifacts

- `backend/Dockerfile`
- `frontend/Dockerfile`
- `frontend/nginx.conf`
- `docker-compose.production.yml`
- `deploy/production/Caddyfile`
- `deploy/production/backend.env.example`
- `deploy/production/neo4j.env.example`
- `.github/workflows/deploy-production.yml`
- `scripts/ops/bootstrap-production-vm.sh`
- `scripts/ops/run-production-backup.sh`

## Local Host Setup

1. Bootstrap host:
   - `sudo APP_USER="$USER" APP_DIR="$HOME/server/ece493_2026w_group09" bash scripts/ops/bootstrap-production-vm.sh`
2. Ensure repo lives at:
   - `~/server/ece493_2026w_group09`
3. Create env files:
   - `cp deploy/production/backend.env.example deploy/production/backend.env`
   - `cp deploy/production/neo4j.env.example deploy/production/neo4j.env`
4. Fill secrets in env files.

   At minimum, `deploy/production/backend.env` needs `AUTH_TOTP_ENCRYPTION_KEY` in addition to the graph and dataset-refresh secrets already listed in the env template.

## First Bring-Up

```bash
cd ~/server/ece493_2026w_group09

mkdir -p ops-data/sqlite \
         ops-data/neo4j/data \
         ops-data/neo4j/logs \
         ops-data/neo4j/import \
         ops-data/caddy/data \
         ops-data/caddy/config \
         ops-data/backups

docker compose -f docker-compose.production.yml down --remove-orphans
docker compose -f docker-compose.production.yml up -d --build
docker compose -f docker-compose.production.yml ps
```

Neo4j Browser is exposed for local-host access only:

- `http://localhost:7474`

## Auto Deploy (GitHub -> Local Machine)

Auto deploy is implemented using a self-hosted runner on your local machine.

Workflow:

1. Push to `production` (or run `Deploy Production` manually)
2. `Deploy Production` runs on self-hosted runner
3. Runner executes:
   - `git fetch --all --prune`
   - `git checkout production`
   - `git pull --ff-only origin production`
   - select Docker context from `DEPLOY_DOCKER_CONTEXT` (if unset, use runner current context from `docker context show`, fallback `default`)
   - `docker --context "<resolved-context>" compose -f docker-compose.production.yml down --remove-orphans`
   - stop/remove any other Docker containers still publishing `80/443`
   - if ports `80/443` are still occupied, collect diagnostics, probe localhost headers, and attempt to stop common host web services with `sudo -n`
   - `docker --context "<resolved-context>" compose -f docker-compose.production.yml up -d --build`

Recommended safeguard: keep branch protection on `production` and require `CI Checks` before merge/push.

Optional repo variable:

- `LOCAL_DEPLOY_PATH` (if omitted, defaults to `~/server/ece493_2026w_group09`)
- `DEPLOY_DOCKER_CONTEXT` (if omitted, uses runner current context from `docker context show`, fallback `default`)

## Scheduler Alerts

Editable distribution list:

```env
DATASET_REFRESH_SCHEDULER_ALERT_EMAIL_TO=jgilland@ualberta.ca
```

SMTP is required for email delivery:

- `DATASET_REFRESH_SMTP_HOST`
- `DATASET_REFRESH_SMTP_PORT`
- `DATASET_REFRESH_SMTP_SECURE`
- `DATASET_REFRESH_SMTP_USER`
- `DATASET_REFRESH_SMTP_PASSWORD`
- `DATASET_REFRESH_SMTP_FROM`

Without SMTP config, scheduler still runs and logs alerts, but no emails are sent.

## Backups

Default backup plan:

- Local nightly backup
- 14-day retention
- SQLite file + Neo4j archive

Manual run:

```bash
bash scripts/ops/run-production-backup.sh
```

Cron entry example:

```cron
30 2 * * * cd ~/server/ece493_2026w_group09 && RETENTION_DAYS=14 bash scripts/ops/run-production-backup.sh >> ops-data/backups/backup.log 2>&1
```

## Manual Rollback

```bash
cd ~/server/ece493_2026w_group09

git log --oneline -n 5
git checkout <LAST_KNOWN_GOOD_COMMIT>
docker compose -f docker-compose.production.yml down --remove-orphans
docker compose -f docker-compose.production.yml up -d --build
docker compose -f docker-compose.production.yml ps
```

Then switch back when ready:

```bash
git checkout production
```
