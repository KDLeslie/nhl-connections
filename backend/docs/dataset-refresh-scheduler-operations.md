# Dataset Refresh Scheduler Operations (UC-38)

## Scope

This runbook covers the external scheduler process that triggers UC-38 daily dataset refresh runs through:

- `POST /api/admin/dataset-refresh/runs` with `triggerType=scheduled`
- `x-player-role: backend_service`
- `x-internal-caller-secret: $DATASET_REFRESH_INTERNAL_CALLER_SECRET`

## Runtime Policy

- Schedule time: **09:00 UTC daily** (fixed UTC, no local-time drift)
- Trigger source: **external process** (not in-process API cron)
- Catch-up policy: on scheduler startup, trigger the **most recent missed slot** immediately
- Overlap policy: if another refresh is still in progress, skip the new slot and alert
- Trigger retry policy: 3 attempts with exponential backoff
- Alert policy: logs + SMTP email to `jgilland@ualberta.ca`
- Environment gate: scheduler runs only when enabled and in production mode

## Required Environment Variables

- `DATASET_REFRESH_INTERNAL_CALLER_SECRET`
- `DATASET_REFRESH_SCHEDULER_ENABLED=true`
- `DATASET_REFRESH_SCHEDULER_BASE_URL`
- `DATASET_REFRESH_SCHEDULER_TRIGGER_HOUR_UTC=9`
- `DATASET_REFRESH_SCHEDULER_STARTUP_CATCHUP_ENABLED=true`
- `DATASET_REFRESH_SCHEDULER_MAX_TRIGGER_RETRIES=3`
- `DATASET_REFRESH_SCHEDULER_RETRY_BASE_DELAY_MS=1000`
- `DATASET_REFRESH_SCHEDULER_POLL_INTERVAL_MS=60000`
- `DATASET_REFRESH_SCHEDULER_ALERT_EMAIL_TO=jgilland@ualberta.ca`
- `DATASET_REFRESH_SMTP_HOST`
- `DATASET_REFRESH_SMTP_PORT`
- `DATASET_REFRESH_SMTP_SECURE`
- `DATASET_REFRESH_SMTP_USER`
- `DATASET_REFRESH_SMTP_PASSWORD`
- `DATASET_REFRESH_SMTP_FROM`

## Process Commands

- API server: `npm run start -w backend`
- Scheduler: `npm run start:dataset-refresh-scheduler -w backend`

## Single-VM systemd Pattern

Use two services on the same VM:

1. `ece493-backend.service` for the API
2. `ece493-dataset-refresh-scheduler.service` for the scheduler

Both services should reference the same `.env` values for `SQLITE_DB_PATH` and dataset-refresh credentials.

## Health Verification

1. Confirm scheduler process logs startup and next-slot processing.
2. Confirm a `scheduled_daily` run is created for the 09:00 UTC slot.
3. Confirm run status transitions to `published`, `completed_no_change`, or a failed terminal status.
4. For overlap simulation, verify skip behavior logs and alert email delivery.
5. For trigger-failure simulation, verify retry attempts and post-retry alert email.
