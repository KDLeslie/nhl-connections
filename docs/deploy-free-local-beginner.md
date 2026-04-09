# Beginner Guide: Host On Your Own Linux Computer (Public + Local)

This guide is for your setup:

- OS: Linux Mint 22 Cinnamon
- Host machine path: `~/server/ece493_2026w_group09`
- Public internet + local network access
- Keep GitHub auto-deploy if feasible

This guide replaces Oracle steps with local-host steps.

## 1. Big Picture

You will:

1. Run production services on your Linux Mint machine with Docker Compose.
2. Forward router ports so internet users can reach your app.
3. Set up dynamic DNS so users can find your home IP if it changes.
4. Optionally (recommended) enable HTTPS with Caddy + domain.
5. Configure a self-hosted GitHub Actions runner for auto-deploy.

## 2. Prerequisites

1. GitHub repo for this project.
2. Docker Desktop already working (you already have this).
3. Router admin access (you already have this).
4. Your Linux machine can stay on 24/7 (you already confirmed this).

## 3. Check Whether Your Public IP Changes (Your Question #4)

Do this now:

1. Open `https://ifconfig.me` and note the IP.
2. In router admin page, find WAN/Public IP and confirm it matches.
3. Repeat once a day for 2-3 days.

If it changes, your IP is dynamic.

Most home connections are dynamic, so use free dynamic DNS either way.

## 4. Create A Free Dynamic DNS Name (Recommended)

Use DuckDNS (free):

1. Go to `https://www.duckdns.org/`.
2. Sign in with Google/GitHub/etc.
3. Create a subdomain, for example `ece493group09.duckdns.org`.
4. Keep your DuckDNS token from the dashboard.

## 5. Prepare Local Deploy Folder

On your Linux machine:

```bash
mkdir -p ~/server/ece493_2026w_group09
cd ~/server/ece493_2026w_group09
git clone <YOUR_GITHUB_REPO_URL> .
```

Run bootstrap script (installs missing basics, opens UFW, prepares dir):

```bash
sudo APP_USER="$USER" APP_DIR="$HOME/server/ece493_2026w_group09" bash scripts/ops/bootstrap-production-vm.sh
```

Log out/in once after this so docker group changes apply cleanly.

## 6. Configure Router Port Forwarding

In router admin:

1. Port forward external TCP `80` -> your Linux machine LAN IP port `80`.
2. Port forward external TCP `443` -> your Linux machine LAN IP port `443`.
3. Optional only if needed: SSH external TCP `22` -> local `22` (avoid unless necessary).
4. Reserve static LAN IP/DHCP reservation for your Linux machine.

## 7. Create Production Env Files

```bash
cd ~/server/ece493_2026w_group09
cp deploy/production/backend.env.example deploy/production/backend.env
cp deploy/production/neo4j.env.example deploy/production/neo4j.env
```

Edit both:

```bash
nano deploy/production/backend.env
nano deploy/production/neo4j.env
```

Set minimum required values:

1. `GRAPH_NEO4J_PASSWORD` in backend env
2. Matching password inside `NEO4J_AUTH` in neo4j env (`NEO4J_AUTH=neo4j/<same-password>`)
3. `AUTH_TOTP_ENCRYPTION_KEY` strong random value
4. `DATASET_REFRESH_INTERNAL_CALLER_SECRET` strong random value
5. `PRIVATE_LOBBY_INVITE_BASE_URL`
   - if HTTP first: `http://<your-public-ip-or-domain>/lobbies`
   - if HTTPS: `https://<your-domain>/lobbies`

Alert recipients list stays editable:

```env
DATASET_REFRESH_SCHEDULER_ALERT_EMAIL_TO=jgilland@ualberta.ca
```

## 8. SMTP Email Alerts (Beginner Friendly Setup)

Use a free SMTP provider (Brevo or SMTP2GO free tier).

Fill these in `deploy/production/backend.env`:

- `DATASET_REFRESH_SMTP_HOST`
- `DATASET_REFRESH_SMTP_PORT`
- `DATASET_REFRESH_SMTP_SECURE`
- `DATASET_REFRESH_SMTP_USER`
- `DATASET_REFRESH_SMTP_PASSWORD`
- `DATASET_REFRESH_SMTP_FROM`

If left blank, scheduler still runs but emails will not send.

## 9. First Production Start (Manual)

```bash
cd ~/server/ece493_2026w_group09

mkdir -p ops-data/sqlite \
         ops-data/neo4j/data \
         ops-data/neo4j/logs \
         ops-data/neo4j/import \
         ops-data/caddy/data \
         ops-data/caddy/config \
         ops-data/backups

docker compose -f docker-compose.production.yml up -d --build
docker compose -f docker-compose.production.yml ps
```

Check logs:

```bash
docker compose -f docker-compose.production.yml logs --tail=100 backend
docker compose -f docker-compose.production.yml logs --tail=100 scheduler
docker compose -f docker-compose.production.yml logs --tail=100 caddy
```

Neo4j Browser (local machine only):

- `http://localhost:7474`

## 10. Public Access Test

From another device not on your local machine:

1. Open `http://<your-public-ip>/`
2. Confirm frontend loads.

From your own machine:

```bash
curl -i http://127.0.0.1:3100/api/internal/validation/active-dataset?requestContext=new_match
```

## 11. HTTPS Recommendation (Practical Difference)

Practical difference:

- HTTP: traffic is not encrypted (not recommended for public login traffic).
- HTTPS: encrypted and safer for public internet use.

Best judgment: use HTTPS for public deployment.

How to do it for free:

1. Use your DuckDNS domain.
2. Point DuckDNS to your current public IP.
3. Update Caddyfile to use your domain and enable automatic HTTPS.

Example Caddyfile target config:

```caddyfile
ece493group09.duckdns.org {
  encode gzip zstd
  reverse_proxy /api/* backend:3100
  reverse_proxy /realtime/* backend:3100
  reverse_proxy frontend:80
}
```

Then restart:

```bash
docker compose -f docker-compose.production.yml up -d --build caddy
```

After HTTPS works, set:

```env
PRIVATE_LOBBY_INVITE_BASE_URL=https://ece493group09.duckdns.org/lobbies
```

## 12. Keep DuckDNS Updated (If IP Changes)

Create updater script:

```bash
mkdir -p ~/server/ece493_2026w_group09/scripts/local
nano ~/server/ece493_2026w_group09/scripts/local/update-duckdns.sh
```

Script content:

```bash
#!/usr/bin/env bash
set -euo pipefail
DOMAIN="<your-duckdns-subdomain>"
TOKEN="<your-duckdns-token>"
curl -fsS "https://www.duckdns.org/update?domains=${DOMAIN}&token=${TOKEN}&ip="
```

Make executable:

```bash
chmod +x ~/server/ece493_2026w_group09/scripts/local/update-duckdns.sh
```

Run every 5 minutes:

```bash
crontab -e
```

Add:

```cron
*/5 * * * * ~/server/ece493_2026w_group09/scripts/local/update-duckdns.sh >/dev/null 2>&1
```

## 13. GitHub Auto-Deploy On Local Machine (Recommended)

Use a self-hosted GitHub runner on this machine.

1. In GitHub repo: `Settings` -> `Actions` -> `Runners` -> `New self-hosted runner`.
2. Choose Linux x64 and copy commands GitHub gives you.
3. Install runner in a folder like `~/actions-runner`.
4. Start runner and install as service (GitHub page provides commands).
5. Ensure labels include `self-hosted` and `linux`.

Deploy workflow already expects this.

Optional: set repo variable `LOCAL_DEPLOY_PATH` to:

```text
/home/<your-username>/server/ece493_2026w_group09
```

## 14. Trigger First Auto Deploy

```bash
cd ~/server/ece493_2026w_group09
git checkout production
git pull
git add .
git commit -m "Switch deployment docs to local host"
git push origin production
```

In GitHub Actions:

1. `Deploy Production` should run on your self-hosted runner after push to `production`.
2. Keep branch protection on `production` if you want `CI Checks` enforced before deploy.

## 15. Daily Scheduler Verification

```bash
docker compose -f docker-compose.production.yml logs -f scheduler
```

You should see startup catch-up and daily slot behavior around 09:00 UTC.

## 16. Backups (Important)

Test once:

```bash
cd ~/server/ece493_2026w_group09
bash scripts/ops/run-production-backup.sh
ls -lah ops-data/backups
```

Add nightly cron:

```cron
30 2 * * * cd ~/server/ece493_2026w_group09 && RETENTION_DAYS=14 bash scripts/ops/run-production-backup.sh >> ops-data/backups/backup.log 2>&1
```

## 17. Manual Rollback

```bash
cd ~/server/ece493_2026w_group09
git log --oneline -n 5
git checkout <LAST_KNOWN_GOOD_COMMIT>
docker compose -f docker-compose.production.yml up -d --build
docker compose -f docker-compose.production.yml ps
```

Return to normal after incident:

```bash
git checkout production
```

## 18. Success Checklist

You are done when:

1. Local access works: `http://localhost/` (or your local IP).
2. Public access works from outside your network.
3. CI-gated auto-deploy runs on pushes to `production`.
4. Scheduler runs in production and logs expected events.
5. Backups are created nightly.

## 19. Docker CLI Monitoring And Management (Default Context)

Use these commands when your production deploy runs in Docker `default` context (not `desktop-linux`).

Go to deploy directory first:

```bash
cd ~/server/ece493_2026w_group09
```

Confirm active context and available contexts:

```bash
docker context show
docker context ls
```

List production services and state:

```bash
docker --context default compose -f docker-compose.production.yml ps
```

Show all containers (running + stopped) for quick troubleshooting:

```bash
docker --context default ps -a --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.Ports}}'
```

Follow logs for one service:

```bash
docker --context default compose -f docker-compose.production.yml logs -f backend
docker --context default compose -f docker-compose.production.yml logs -f neo4j
docker --context default compose -f docker-compose.production.yml logs -f scheduler
docker --context default compose -f docker-compose.production.yml logs -f caddy
docker --context default compose -f docker-compose.production.yml logs -f frontend
```

Tail recent logs for all services:

```bash
docker --context default compose -f docker-compose.production.yml logs --tail=200
```

Check restart loops or unhealthy containers:

```bash
docker --context default ps -a --filter "status=restarting"
docker --context default ps -a --filter "health=unhealthy"
```

Restart one service:

```bash
docker --context default compose -f docker-compose.production.yml restart backend
```

Restart full stack:

```bash
docker --context default compose -f docker-compose.production.yml restart
```

Rebuild + redeploy all services:

```bash
docker --context default compose -f docker-compose.production.yml up -d --build
```

Start/stop entire stack without deleting volumes:

```bash
docker --context default compose -f docker-compose.production.yml stop
docker --context default compose -f docker-compose.production.yml start
```

Stop and remove stack containers/network (preserves bind-mounted data):

```bash
docker --context default compose -f docker-compose.production.yml down --remove-orphans
```

Open shell inside a running container:

```bash
docker --context default exec -it ece493_2026w_group09-backend-1 sh
docker --context default exec -it ece493_2026w_group09-neo4j-1 bash
```

Check resource usage:

```bash
docker --context default stats --no-stream
```

See image and volume usage:

```bash
docker --context default system df
```

Safe-ish cleanup of dangling images/cache:

```bash
docker --context default image prune -f
docker --context default builder prune -f
```

## 20. Common Neo4j Cypher Queries (Teams, Years, Players)

These queries match this project graph shape:

- Nodes: `(:CanonicalPlayer)`
- Relationship: `[:TEAMMATE]`
- Player keys: `canonicalPlayerId`, `displayName`, `normalizedName`, `status`
- Relationship keys: `relationshipId`, `relationshipStatus`, `supportingTeamId`, `supportingSeasonLabel`, `supportingGameId`, `supportingGameType`, `lastValidatedFromSourceAt`, `lastQueryReadyAt`

Tip: in Neo4j Browser, define parameters once and reuse them:

```cypher
:param playerId => '8478402';
:param playerName => 'connor mcdavid';
:param teamId => '22';
:param seasonLabel => '2023-2024';
```

### Quick sanity checks

Count players and teammate edges:

```cypher
MATCH (p:CanonicalPlayer)
RETURN count(p) AS playerCount;

MATCH ()-[r:TEAMMATE]->()
RETURN count(r) AS teammateRelationshipCount;
```

List which relationship statuses exist:

```cypher
MATCH ()-[r:TEAMMATE]->()
RETURN r.relationshipStatus AS status, count(*) AS count
ORDER BY count DESC;
```

### Find players (by id or name)

Player by exact canonical ID:

```cypher
MATCH (p:CanonicalPlayer {canonicalPlayerId: $playerId})
RETURN p;
```

Players by partial display name (case-insensitive):

```cypher
MATCH (p:CanonicalPlayer)
WHERE toLower(coalesce(p.displayName, '')) CONTAINS toLower($playerName)
RETURN p.canonicalPlayerId AS playerId,
       p.displayName AS displayName,
       p.status AS status
ORDER BY displayName
LIMIT 50;
```

### Find teammate links for one player

All teammates for a player ID (both incoming and outgoing):

```cypher
MATCH (p:CanonicalPlayer {canonicalPlayerId: $playerId})
MATCH (p)-[r:TEAMMATE]-(other:CanonicalPlayer)
RETURN r.relationshipId AS relationshipId,
       other.canonicalPlayerId AS teammateId,
       other.displayName AS teammateName,
       r.relationshipStatus AS relationshipStatus,
       r.supportingTeamId AS supportingTeamId,
       r.supportingSeasonLabel AS supportingSeasonLabel,
       r.supportingGameType AS supportingGameType
ORDER BY r.lastValidatedFromSourceAt DESC
LIMIT 200;
```

Check if two specific players are directly connected:

```cypher
MATCH (a:CanonicalPlayer {canonicalPlayerId: '8478402'})-[r:TEAMMATE]-(b:CanonicalPlayer {canonicalPlayerId: '8471214'})
RETURN r;
```

### Team-focused queries

All relationships supported by a team ID:

```cypher
MATCH (a:CanonicalPlayer)-[r:TEAMMATE]->(b:CanonicalPlayer)
WHERE r.supportingTeamId = $teamId
RETURN r.relationshipId AS relationshipId,
       a.displayName AS playerA,
       b.displayName AS playerB,
       r.supportingSeasonLabel AS season,
       r.relationshipStatus AS status
ORDER BY season DESC, playerA, playerB
LIMIT 200;
```

Top players by number of teammate links for one team:

```cypher
MATCH (p:CanonicalPlayer)-[r:TEAMMATE]-(:CanonicalPlayer)
WHERE r.supportingTeamId = $teamId
RETURN p.canonicalPlayerId AS playerId,
       p.displayName AS playerName,
       count(r) AS relationshipCount
ORDER BY relationshipCount DESC, playerName
LIMIT 25;
```

List distinct team IDs in the graph:

```cypher
MATCH ()-[r:TEAMMATE]->()
WHERE r.supportingTeamId IS NOT NULL
RETURN r.supportingTeamId AS teamId, count(*) AS relationshipCount
ORDER BY relationshipCount DESC, teamId;
```

### Year/season-focused queries

List distinct seasons available:

```cypher
MATCH ()-[r:TEAMMATE]->()
WHERE r.supportingSeasonLabel IS NOT NULL
RETURN r.supportingSeasonLabel AS seasonLabel, count(*) AS relationshipCount
ORDER BY seasonLabel DESC;
```

Relationships in one season:

```cypher
MATCH (a:CanonicalPlayer)-[r:TEAMMATE]->(b:CanonicalPlayer)
WHERE r.supportingSeasonLabel = $seasonLabel
RETURN r.relationshipId AS relationshipId,
       a.displayName AS playerA,
       b.displayName AS playerB,
       r.supportingTeamId AS teamId,
       r.relationshipStatus AS status
ORDER BY teamId, playerA, playerB
LIMIT 200;
```

Filter by season prefix (example: all `2023-*` seasons):

```cypher
MATCH ()-[r:TEAMMATE]->()
WHERE r.supportingSeasonLabel STARTS WITH '2023-'
RETURN r.supportingSeasonLabel AS seasonLabel,
       count(*) AS relationshipCount
ORDER BY seasonLabel;
```

### Useful path query (shortest connection between two players)

Find one shortest teammate path between two player IDs (up to 6 hops):

```cypher
MATCH (start:CanonicalPlayer {canonicalPlayerId: '8478402'}),
      (target:CanonicalPlayer {canonicalPlayerId: '8471214'})
MATCH p = shortestPath((start)-[:TEAMMATE*..6]-(target))
RETURN p;
```

### Optional: only show active/query-ready relationships

Use this pattern in `WHERE` when you want relationships currently valid for gameplay:

```cypher
WHERE r.relationshipStatus = 'active'
  AND coalesce(r.isInQueryReadySnapshot, false) = true
```

### Nuclear: delete all nodes and relationships

```cypher
MATCH (n) DETACH DELETE n;
```

## 21. SQLite queries to see why things are so slow

### See recent dataset refresh runs

```sqlite
SELECT
  r.refresh_run_id,
  ROUND((julianday(r.completed_at)-julianday(r.actual_start_at))*86400.0, 1) AS duration_s,
  ROUND(LENGTH(p.relationship_snapshot)/1024.0/1024.0, 2) AS snapshot_mb,
  p.source_cutoff_at
FROM dataset_refresh_runs r
JOIN dataset_refresh_published_versions p
  ON p.published_from_refresh_run_id = r.refresh_run_id
WHERE r.run_status = 'published'
ORDER BY r.actual_start_at DESC
LIMIT 20;
```

### Prune recent dataset refresh runs (increase HOURS to remove less data)

```bash
HOURS=1

sqlite3 /home/jason/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite "
BEGIN IMMEDIATE;

DELETE FROM dataset_refresh_candidate_versions
WHERE applied_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${HOURS} hours');

DELETE FROM dataset_refresh_published_versions
WHERE published_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${HOURS} hours')
  AND is_current = 0;

COMMIT;
VACUUM;
"
```

### See how many dataset refresh runs would be pruned by above

```bash
HOURS=1

sqlite3 /home/jason/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite "
SELECT 'candidate', COUNT(*)
FROM dataset_refresh_candidate_versions
WHERE applied_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${HOURS} hours')
UNION ALL
SELECT 'published', COUNT(*)
FROM dataset_refresh_published_versions
WHERE published_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${HOURS} hours')
  AND is_current = 0;
"
```